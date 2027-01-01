(function () {
  // 读取公开数据并更新页面上的 P vs NP 进度元素

  var DATA_BASE = "https://data.pequalnp.com/";
  var HEAD_URL = DATA_BASE + "head.json";
  var OVERVIEW_URL = DATA_BASE + "data/map/overview.live.json";
  var CACHE_KEY = "vemiy-pnp-derived-v1";
  var CACHE_TTL = 10 * 60 * 1000;
  var REFRESH_MS = 60 * 1000;

  var loading = false;

  function fmt(value) {
    return typeof value === "number" && isFinite(value)
      ? value.toLocaleString("en-US")
      : "";
  }

  function dateOnly(value) {
    return typeof value === "string" && value.length >= 10
      ? value.slice(0, 10)
      : "";
  }

  function setText(key, value) {
    if (value === undefined || value === null || value === "") return;
    var nodes = document.querySelectorAll('[data-pnp="' + key + '"]');
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].textContent = value;
    }
  }

  function setStatus(label, paused) {
    setText("status", label);
    var nodes = document.querySelectorAll("[data-pnp-status]");
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].classList.toggle("is-paused", paused);
    }
  }

  function resolveStatus(head) {
    var activeAgents =
      head &&
      typeof head.agents_now_total === "number" &&
      isFinite(head.agents_now_total)
        ? Math.floor(head.agents_now_total)
        : 0;
    if (activeAgents > 0) {
      return { label: fmt(activeAgents) + " 个 Agent 运行中", paused: false };
    }
    var notice = head && head.notice;
    var title = (notice && notice.title) || "";
    var text = (notice && notice.text) || "";
    var combined = (title + " " + text).toLowerCase();
    if (/back at work|live again|resumed|恢复/.test(combined)) {
      return { label: "运行中", paused: false };
    }
    if (/paused|deep research/.test(combined)) {
      return { label: "暂停更新", paused: true };
    }
    return { label: "运行中", paused: false };
  }

  function fetchJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    });
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch (error) {
      // 存储不可用时仅保留本次结果
    }
  }

  function findCounts(programs, side) {
    for (var i = 0; i < programs.length; i += 1) {
      var title = String(programs[i].title || "").toLowerCase();
      if (side === "not equal" && title.indexOf("not equal") === 0) {
        return programs[i].counts || null;
      }
      if (side === "equal" && title.indexOf("equal") === 0) {
        return programs[i].counts || null;
      }
    }
    return null;
  }

  function summarizeLines(plan, side) {
    var lines = plan && Array.isArray(plan.lines) ? plan.lines : [];
    var live = 0;
    var stood = 0;
    var total = 0;
    for (var i = 0; i < lines.length; i += 1) {
      if (lines[i].side !== side) continue;
      total += 1;
      if (lines[i].status === "live") live += 1;
      else if (lines[i].status === "stood_down") stood += 1;
    }
    if (live > 0) return live + " 条推进中";
    if (stood > 0) return stood + " 条暂缓";
    if (total > 0) return total + " 条";
    return "";
  }

  function loadDerived(head) {
    var cached = readCache();
    if (cached && cached.at && Date.now() - cached.at < CACHE_TTL) {
      return Promise.resolve(cached);
    }

    var planPath =
      head && head.files && head.files.plan_v2 ? head.files.plan_v2 : "";
    var overviewRequest = fetchJson(OVERVIEW_URL).then(function (data) {
      var programs = data && Array.isArray(data.programs) ? data.programs : [];
      return {
        eq: findCounts(programs, "equal"),
        neq: findCounts(programs, "not equal"),
      };
    });
    var planRequest = planPath
      ? fetchJson(DATA_BASE + planPath)
          .then(function (plan) {
            return {
              eqLines: summarizeLines(plan, "equal"),
              neqLines: summarizeLines(plan, "not equal"),
            };
          })
          .catch(function () {
            return {};
          })
      : Promise.resolve({});

    return Promise.all([overviewRequest, planRequest])
      .then(function (results) {
        var overview = results[0] || {};
        var plan = results[1] || {};
        var slim = {
          at: Date.now(),
          eq: overview.eq || null,
          neq: overview.neq || null,
          eqLines: plan.eqLines || "",
          neqLines: plan.neqLines || "",
        };
        writeCache(slim);
        return slim;
      })
      .catch(function () {
        return cached || null;
      });
  }

  function applyCounts(prefix, counts) {
    if (!counts) return;
    setText(prefix + "-checked", fmt(counts.checked));
    setText(prefix + "-conjecture", fmt(counts.conjecture));
    setText(prefix + "-inwork", fmt(counts.in_work));
    setText(prefix + "-refuted", fmt(counts.refuted));
    setText(prefix + "-blocked", fmt(counts.blocked));
  }

  function applyDerived(derived) {
    if (!derived) return;
    applyCounts("eq", derived.eq);
    applyCounts("neq", derived.neq);
    setText("eq-lines", derived.eqLines);
    setText("neq-lines", derived.neqLines);
  }

  function applyHead(head) {
    if (!head) return;
    var counters = head.counters || {};
    setText("checked", fmt(counters.checked));
    setText("lemmas", fmt(counters.lemmas));
    setText("points", fmt(counters.points));
    setText("conjecture", fmt(counters.conjecture));
    setText("refuted", fmt(counters.refuted));
    setText("participants", fmt(head.outside && head.outside.count));
    setText("sessions", fmt(head.sessions_total));
    setText("generated", dateOnly(head.generated_at));
    setText("started", dateOnly(head.started_at));
    if (head.status) {
      var headline = String(head.status.headline || "").trim();
      var bodyText = String(head.status.text || "").trim();
      if (headline && bodyText.indexOf(headline) === 0) {
        bodyText = bodyText.slice(headline.length).trim();
      }
      setText("headline", headline);
      setText("status-text", bodyText);
    }
    var state = resolveStatus(head);
    setStatus(state.label, state.paused);
  }

  function refresh() {
    if (loading || !document.querySelector("[data-pnp]")) return;
    loading = true;
    fetchJson(HEAD_URL)
      .then(function (head) {
        applyHead(head);
        return loadDerived(head);
      })
      .then(applyDerived)
      .catch(function () {
        // 请求失败时保留页面内置快照
      })
      .then(function () {
        loading = false;
      });
  }

  if (!window.__vemiyPnpBound) {
    window.__vemiyPnpBound = true;
    document.addEventListener("astro:page-load", refresh);
    document.addEventListener("swup:content:replace", refresh);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", refresh, { once: true });
    }
    window.setInterval(function () {
      if (!document.hidden) refresh();
    }, REFRESH_MS);
  }
  refresh();
})();
