const PdfEditorPageSidebar = (() => {
  let dragFrom = null;
  let core = null;

  async function renderThumbnails() {
    const list = document.getElementById("page-thumbnails");
    if (!list || !core) return;
    list.innerHTML = "";
    const pdfDoc = core.getPdfDoc();
    if (!pdfDoc) {
      document.getElementById("page-sidebar")?.setAttribute("hidden", "");
      return;
    }
    document.getElementById("page-sidebar")?.removeAttribute("hidden");

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const viewport = page.getViewport({ scale: 0.18 });
      const c = document.createElement("canvas");
      c.width = viewport.width;
      c.height = viewport.height;
      try {
        await page.render({ canvas: c, viewport }).promise;
      } catch {
        await page.render({ canvasContext: c.getContext("2d"), viewport }).promise;
      }

      const item = document.createElement("li");
      item.className = "thumb-item";
      item.draggable = true;
      item.dataset.page = String(i);
      if (i === core.getPageNum()) item.classList.add("active");

      const img = document.createElement("img");
      img.src = c.toDataURL("image/jpeg", 0.82);
      img.alt = `Page ${i}`;
      const label = document.createElement("span");
      label.textContent = String(i);

      item.appendChild(img);
      item.appendChild(label);

      item.addEventListener("click", () => {
        core.goToPage(i);
      });

      item.addEventListener("dragstart", () => {
        dragFrom = i;
        item.classList.add("dragging");
      });
      item.addEventListener("dragend", () => {
        dragFrom = null;
        item.classList.remove("dragging");
      });
      item.addEventListener("dragover", (e) => {
        e.preventDefault();
      });
      item.addEventListener("drop", async (e) => {
        e.preventDefault();
        const to = Number(item.dataset.page);
        if (!dragFrom || dragFrom === to) return;
        await window.PdfEditorDocOps?.reorderPages(dragFrom, to);
        dragFrom = null;
      });

      list.appendChild(item);
    }
  }

  function init(api) {
    core = api;
    api.onDocumentLoaded(() => renderThumbnails());
    api.onPageRendered(() => renderThumbnails());
  }

  return { init, renderThumbnails };
})();