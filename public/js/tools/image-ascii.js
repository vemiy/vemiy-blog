(function () {
  // 将本地图片转换为 ASCII 字符画或点阵扫描文本

  var ASCII_CHARS = " .:-=+*#%@";

  function initImageAscii() {
    var root = document.getElementById("asciiTool");
    if (!root || root.dataset.asciiBound === "1") return;

    var fileInput = document.getElementById("asciiFile");
    var pickBtn = document.getElementById("asciiPickBtn");
    var drop = document.getElementById("asciiDrop");
    var placeholder = document.getElementById("asciiPlaceholder");
    var preview = document.getElementById("asciiPreview");
    var modeSelect = document.getElementById("asciiMode");
    var colsInput = document.getElementById("asciiCols");
    var colsVal = document.getElementById("asciiColsVal");
    var contrastInput = document.getElementById("asciiContrast");
    var contrastVal = document.getElementById("asciiContrastVal");
    var thresholdInput = document.getElementById("asciiThreshold");
    var thresholdVal = document.getElementById("asciiThresholdVal");
    var invertInput = document.getElementById("asciiInvert");
    var output = document.getElementById("asciiOutput");
    var copyBtn = document.getElementById("asciiCopy");
    var downloadBtn = document.getElementById("asciiDownload");
    if (!fileInput || !drop || !output) return;

    var canvas = document.createElement("canvas");
    var context = canvas.getContext("2d", { willReadFrequently: true });
    var image = null;
    var objectUrl = null;

    function updateLabels() {
      colsVal.textContent = colsInput.value;
      contrastVal.textContent = parseFloat(contrastInput.value).toFixed(1);
      thresholdVal.textContent = thresholdInput.value;
      thresholdInput.disabled = modeSelect.value !== "dot";
    }

    function render() {
      updateLabels();
      if (!image || !context) return;

      var cols = parseInt(colsInput.value, 10) || 96;
      var mode = modeSelect.value;
      var contrast = parseFloat(contrastInput.value) || 1;
      var threshold = parseInt(thresholdInput.value, 10) || 128;
      var invert = invertInput.checked;
      var ratio = image.naturalHeight / image.naturalWidth;
      var rows = Math.max(1, Math.round((cols * ratio) / 2));

      canvas.width = cols;
      canvas.height = rows;
      context.drawImage(image, 0, 0, cols, rows);
      var data = context.getImageData(0, 0, cols, rows).data;

      var lines = [];
      for (var y = 0; y < rows; y += 1) {
        var line = "";
        for (var x = 0; x < cols; x += 1) {
          var offset = (y * cols + x) * 4;
          var luminance =
            0.2126 * data[offset] +
            0.7152 * data[offset + 1] +
            0.0722 * data[offset + 2];
          luminance = (luminance - 128) * contrast + 128;
          if (invert) luminance = 255 - luminance;
          luminance = Math.max(0, Math.min(255, luminance));

          if (mode === "dot") {
            line += luminance >= threshold ? "●" : "·";
          } else {
            var index = Math.floor((luminance / 255) * (ASCII_CHARS.length - 1));
            line += ASCII_CHARS.charAt(index);
          }
        }
        lines.push(line);
      }

      output.textContent = lines.join("\n");
      copyBtn.disabled = false;
      downloadBtn.disabled = false;
    }

    function loadFile(file) {
      if (!file || !file.type || file.type.indexOf("image/") !== 0) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      var next = new Image();
      next.onload = function () {
        image = next;
        preview.src = objectUrl;
        preview.hidden = false;
        placeholder.hidden = true;
        render();
      };
      next.onerror = function () {
        output.textContent = "图片读取失败，请更换文件。";
      };
      next.src = objectUrl;
    }

    pickBtn.addEventListener("click", function () {
      fileInput.click();
    });
    fileInput.addEventListener("change", function () {
      if (fileInput.files && fileInput.files[0]) loadFile(fileInput.files[0]);
    });

    ["dragenter", "dragover"].forEach(function (name) {
      drop.addEventListener(name, function (event) {
        event.preventDefault();
        drop.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach(function (name) {
      drop.addEventListener(name, function (event) {
        event.preventDefault();
        drop.classList.remove("drag-over");
      });
    });
    drop.addEventListener("drop", function (event) {
      var files = event.dataTransfer && event.dataTransfer.files;
      if (files && files[0]) loadFile(files[0]);
    });

    [modeSelect, colsInput, contrastInput, thresholdInput, invertInput].forEach(function (input) {
      input.addEventListener("input", render);
      input.addEventListener("change", render);
    });

    copyBtn.addEventListener("click", function () {
      var text = output.textContent || "";
      if (!text) return;
      var copy = window.VemiyTools ? window.VemiyTools.copyText(text) : Promise.resolve();
      copy.then(function () {
        copyBtn.textContent = "已复制";
        setTimeout(function () {
          copyBtn.textContent = "复制结果";
        }, 1200);
      });
    });

    downloadBtn.addEventListener("click", function () {
      var text = output.textContent || "";
      if (!text) return;
      if (window.VemiyTools) window.VemiyTools.downloadText("ascii-art.txt", text);
    });

    root.dataset.asciiBound = "1";
    updateLabels();
  }

  if (window.VemiyTools) window.VemiyTools.initOnView("image-ascii", initImageAscii);
  else initImageAscii();
})();
