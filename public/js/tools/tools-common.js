(function () {
  // 工具页公共能力：初始化调度、复制文本与下载文件

  if (window.VemiyTools) return;

  function initOnView(name, init) {
    var key = "__vemiyToolBound_" + name;
    if (window[key]) return;
    window[key] = true;
    ["DOMContentLoaded", "astro:page-load", "swup:content:replace", "pjax:complete"].forEach(function (event) {
      document.addEventListener(event, init);
    });
    init();
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;top:-9999px;opacity:0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } catch (error) {
      // 忽略复制失败
    }
    area.remove();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function downloadText(filename, text, type) {
    var blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  window.VemiyTools = {
    initOnView: initOnView,
    copyText: copyText,
    downloadText: downloadText,
  };
})();
