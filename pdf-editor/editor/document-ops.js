const PdfEditorDocOps = (() => {
  let core = null;

  async function mergeFiles(fileList) {
    if (!core?.getPdfBytes() || !fileList?.length) return;
    PdfEditorUi.setProgress(true, "Merging PDFs…");
    try {
      const doc = await PDFLib.PDFDocument.load(core.getPdfBytes());
      for (const file of fileList) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const other = await PDFLib.PDFDocument.load(bytes);
        const pages = await doc.copyPages(other, other.getPageIndices());
        pages.forEach((p) => doc.addPage(p));
      }
      const merged = await doc.save();
      await core.replacePdfBytes(merged, { keepAnnotations: true });
      core.showMessage(`Merged ${fileList.length} file(s).`, "info");
    } catch (err) {
      core.showMessage(`Merge failed: ${err.message || err}`, "error");
    } finally {
      PdfEditorUi.setProgress(false);
    }
  }

  async function extractPages(pageNumbers) {
    if (!core?.getPdfBytes() || !pageNumbers?.length) return;
    const unique = [...new Set(pageNumbers)].sort((a, b) => a - b);
    PdfEditorUi.setProgress(true, "Extracting pages…");
    try {
      const doc = await PDFLib.PDFDocument.load(core.getPdfBytes());
      const out = await PDFLib.PDFDocument.create();
      const copied = await out.copyPages(
        doc,
        unique.map((n) => n - 1)
      );
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      const suffix =
        unique.length === 1
          ? `-page-${unique[0]}`
          : `-pages-${unique.join("-")}`;
      const base = core.outputFilename().replace(/\.pdf$/i, "");
      core.downloadBytes(bytes, `${base}${suffix}.pdf`);
      core.showMessage(`Extracted ${unique.length} page(s).`, "info");
    } catch (err) {
      core.showMessage(`Extract failed: ${err.message || err}`, "error");
    } finally {
      PdfEditorUi.setProgress(false);
    }
  }

  async function extractCurrentPage() {
    if (!core?.getPdfBytes()) return;
    await extractPages([core.getPageNum()]);
  }

  async function reorderPages(fromPage, toPage) {
    if (!core?.getPdfBytes()) return;
    PdfEditorUi.setProgress(true, "Reordering pages…");
    try {
      await core.reorderPages(fromPage, toPage);
    } finally {
      PdfEditorUi.setProgress(false);
    }
  }

  function init(api) {
    core = api;
    window.PdfEditorDocOps = { mergeFiles, extractCurrentPage, extractPages, reorderPages };
    document.getElementById("merge-input")?.addEventListener("change", () => {
      const input = document.getElementById("merge-input");
      const files = [...(input.files || [])];
      input.value = "";
      mergeFiles(files);
    });
  }

  return { init };
})();