const PdfEditorExtract = (() => {
  let core = null;

  function $(id) {
    return document.getElementById(id);
  }

  function openModal() {
    const modal = $("extract-modal");
    const list = $("extract-page-list");
    if (!modal || !list || !core?.getPdfDoc()) {
      core?.showMessage("Open a PDF first.", "info");
      return;
    }

    const pdfDoc = core.getPdfDoc();
    const current = core.getPageNum();
    list.innerHTML = "";

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const label = document.createElement("label");
      label.className = "extract-page-item";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = String(i);
      input.checked = i === current;
      const span = document.createElement("span");
      span.textContent = `Page ${i}`;
      label.appendChild(input);
      label.appendChild(span);
      list.appendChild(label);
    }

    modal.hidden = false;
  }

  function closeModal() {
    $("extract-modal").hidden = true;
  }

  function selectedPages() {
    const inputs = [...document.querySelectorAll("#extract-page-list input:checked")];
    return inputs.map((el) => Number(el.value)).sort((a, b) => a - b);
  }

  async function runExtract() {
    const pages = selectedPages();
    if (!pages.length) {
      core.showMessage("Select at least one page.", "info");
      return;
    }
    closeModal();
    await window.PdfEditorDocOps?.extractPages(pages);
  }

  function init(api) {
    core = api;
    $("btn-extract")?.addEventListener("click", () => {
      PdfEditorUi.toggleMoreMenu?.(false);
      openModal();
    });
    $("extract-select-all")?.addEventListener("click", () => {
      document.querySelectorAll("#extract-page-list input").forEach((el) => {
        el.checked = true;
      });
    });
    $("extract-select-none")?.addEventListener("click", () => {
      document.querySelectorAll("#extract-page-list input").forEach((el) => {
        el.checked = false;
      });
    });
    $("extract-cancel")?.addEventListener("click", closeModal);
    $("extract-run")?.addEventListener("click", runExtract);
  }

  return { init, openModal };
})();