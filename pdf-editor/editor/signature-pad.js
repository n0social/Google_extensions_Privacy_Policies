/* global SAVED_SIGNATURES_KEY */
const PdfEditorSignaturePad = (() => {
  let drawing = false;
  let ctx = null;
  let canvas = null;
  let onUseCallback = null;

  function $(id) {
    return document.getElementById(id);
  }

  function loadSaved() {
    try {
      return JSON.parse(localStorage.getItem(SAVED_SIGNATURES_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveList(list) {
    localStorage.setItem(SAVED_SIGNATURES_KEY, JSON.stringify(list.slice(0, 6)));
    renderSavedList();
  }

  function renderSavedList() {
    const ul = $("saved-signatures");
    if (!ul) return;
    ul.innerHTML = "";
    for (const dataUrl of loadSaved()) {
      const li = document.createElement("li");
      const img = document.createElement("img");
      img.src = dataUrl;
      img.alt = "Saved signature";
      img.addEventListener("click", () => {
        onUseCallback?.(dataUrl);
        closeModal();
      });
      li.appendChild(img);
      ul.appendChild(li);
    }
  }

  function clearPad() {
    if (!ctx || !canvas) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function openModal(onUse) {
    onUseCallback = onUse;
    renderSavedList();
    clearPad();
    $("signature-modal").hidden = false;
    canvas?.focus();
  }

  function closeModal() {
    $("signature-modal").hidden = true;
    onUseCallback = null;
  }

  function init() {
    canvas = $("signature-pad-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    clearPad();

    const point = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * canvas.width;
      const y = ((e.clientY - r.top) / r.height) * canvas.height;
      return { x, y };
    };

    canvas.addEventListener("pointerdown", (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const p = point(e);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = point(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    canvas.addEventListener("pointerup", () => {
      drawing = false;
    });

    $("btn-draw-signature")?.addEventListener("click", () => {
      openModal((dataUrl) => {
        window.__pdfEditorCore?.setPendingDrawnSignature?.(dataUrl);
      });
    });

    $("sig-pad-clear")?.addEventListener("click", clearPad);
    $("sig-pad-cancel")?.addEventListener("click", closeModal);
    $("sig-pad-use")?.addEventListener("click", () => {
      const dataUrl = canvas.toDataURL("image/png");
      const list = loadSaved();
      if (!list.includes(dataUrl)) list.unshift(dataUrl);
      saveList(list);
      onUseCallback?.(dataUrl);
      closeModal();
    });
  }

  return { init, openModal };
})();