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

  async function extractCurrentPage() {
    if (!core?.getPdfBytes()) return;
    const pageNum = core.getPageNum();
    PdfEditorUi.setProgress(true, "Extracting page…");
    try {
      const doc = await PDFLib.PDFDocument.load(core.getPdfBytes());
      const out = await PDFLib.PDFDocument.create();
      const [copied] = await out.copyPages(doc, [pageNum - 1]);
      out.addPage(copied);
      const bytes = await out.save();
      core.downloadBytes(bytes, core.outputFilename().replace(/\.pdf$/i, `-page-${pageNum}.pdf`));
      core.showMessage(`Extracted page ${pageNum}.`, "info");
    } catch (err) {
      core.showMessage(`Extract failed: ${err.message || err}`, "error");
    } finally {
      PdfEditorUi.setProgress(false);
    }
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
    window.PdfEditorDocOps = { mergeFiles, extractCurrentPage, reorderPages };
    document.getElementById("merge-input")?.addEventListener("change", () => {
      const input = document.getElementById("merge-input");
      const files = [...(input.files || [])];
      input.value = "";
      mergeFiles(files);
    });
  }

  return { init };
})();