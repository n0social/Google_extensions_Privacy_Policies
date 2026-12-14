/* global PDF_EDITOR_STORE_REVIEW_URL, REVIEW_PROMPT_STORAGE_KEY, RECENT_FILES_KEY, THEME_STORAGE_KEY, EXPORT_COUNT_KEY */
const PdfEditorUi = (() => {
  let progressDepth = 0;

  function $(id) {
    return document.getElementById(id);
  }

  function syncProgressOverlay() {
    const el = $("progress-overlay");
    if (!el) return;
    const busy = progressDepth > 0;
    el.classList.toggle("is-busy", busy);
    el.hidden = !busy;
    el.setAttribute("aria-hidden", busy ? "false" : "true");
  }

  function setProgress(visible, message = "Working…") {
    const el = $("progress-overlay");
    if (!el) return;
    progressDepth += visible ? 1 : -1;
    if (progressDepth < 0) progressDepth = 0;
    if ($("progress-message")) $("progress-message").textContent = message;
    syncProgressOverlay();
  }

  function resetProgress() {
    progressDepth = 0;
    syncProgressOverlay();
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
    const btn = $("btn-theme");
    if (btn) btn.textContent = theme === "light" ? "Dark mode" : "Light mode";
  }

  function initTheme() {
    let theme = "dark";
    try {
      theme = localStorage.getItem(THEME_STORAGE_KEY) || "dark";
    } catch {
      /* ignore */
    }
    applyTheme(theme);
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
  }

  function toggleMoreMenu(force) {
    const menu = $("more-menu");
    const btn = $("btn-more");
    if (!menu) return;
    const open = typeof force === "boolean" ? force : menu.hidden;
    menu.hidden = !open;
    menu.classList.toggle("is-open", open);
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function openStoreReview() {
    window.open(PDF_EDITOR_STORE_REVIEW_URL, "_blank", "noopener,noreferrer");
  }

  function recordRecentFile(name) {
    if (!name) return;
    try {
      const raw = localStorage.getItem(RECENT_FILES_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const next = [name, ...list.filter((n) => n !== name)].slice(0, 5);
      localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(next));
      renderRecentFiles();
    } catch {
      /* ignore */
    }
  }

  function renderRecentFiles() {
    const ul = $("recent-files");
    if (!ul) return;
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(RECENT_FILES_KEY) || "[]");
    } catch {
      list = [];
    }
    ul.innerHTML = "";
    if (!list.length) {
      ul.hidden = true;
      return;
    }
    ul.hidden = false;
    for (const name of list) {
      const li = document.createElement("li");
      li.textContent = name;
      li.title = "Re-open via Open PDF (browser cannot recall file paths)";
      ul.appendChild(li);
    }
  }

  function setReviewBannerVisible(visible) {
    const banner = $("review-banner");
    if (banner) banner.hidden = !visible;
  }

  async function maybeReviewPrompt() {
    const banner = $("review-banner");
    if (!banner) return;
    try {
      const snooze = Number(localStorage.getItem(REVIEW_PROMPT_STORAGE_KEY) || 0);
      if (Date.now() < snooze) {
        setReviewBannerVisible(false);
        return;
      }
      const exports = Number(localStorage.getItem(EXPORT_COUNT_KEY) || 0);
      setReviewBannerVisible(exports >= 1);
    } catch {
      setReviewBannerVisible(false);
    }
  }

  function snoozeReviewPrompt(days = 30) {
    try {
      localStorage.setItem(
        REVIEW_PROMPT_STORAGE_KEY,
        String(Date.now() + days * 86400000)
      );
    } catch {
      /* ignore */
    }
    setReviewBannerVisible(false);
  }

  function recordSuccessfulExport() {
    try {
      const n = Number(localStorage.getItem(EXPORT_COUNT_KEY) || 0) + 1;
      localStorage.setItem(EXPORT_COUNT_KEY, String(n));
    } catch {
      /* ignore */
    }
    maybeReviewPrompt();
  }

  function initReviewUi() {
    const link = $("leave-review");
    if (link) {
      link.href = PDF_EDITOR_STORE_REVIEW_URL;
      link.addEventListener("click", (e) => {
        e.preventDefault();
        window.open(PDF_EDITOR_STORE_REVIEW_URL, "_blank", "noopener,noreferrer");
      });
    }
    $("review-leave")?.addEventListener("click", (e) => {
      e.preventDefault();
      window.open(PDF_EDITOR_STORE_REVIEW_URL, "_blank", "noopener,noreferrer");
      snoozeReviewPrompt(30);
    });
    $("review-snooze")?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      snoozeReviewPrompt(30);
    });
    maybeReviewPrompt();
  }

  function initVersionLabel() {
    const el = $("app-version");
    if (!el) return;
    try {
      el.textContent = `v${chrome.runtime.getManifest().version}`;
    } catch {
      el.textContent = "";
    }
  }

  function initMoreMenu() {
    toggleMoreMenu(false);
    $("btn-more")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMoreMenu();
    });
    document.addEventListener("click", () => toggleMoreMenu(false));
    $("more-menu")?.addEventListener("click", (e) => e.stopPropagation());

    $("btn-theme")?.addEventListener("click", toggleTheme);

    $("btn-merge")?.addEventListener("click", () => {
      toggleMoreMenu(false);
      $("merge-input")?.click();
    });
    $("btn-leave-rating")?.addEventListener("click", () => {
      toggleMoreMenu(false);
      openStoreReview();
    });
  }

  function initShortcuts(core) {
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable) return;
      if (!core.getTextInputHidden?.()) return;

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "o") {
        e.preventDefault();
        $("file-input")?.click();
      } else if (key === "s") {
        e.preventDefault();
        core.savePdf({ replaceDocument: true });
      } else if (key === "e") {
        e.preventDefault();
        core.savePdf({ replaceDocument: false });
      } else if (key === "p") {
        e.preventDefault();
        core.printPdf();
      } else if (key === "v") {
        core.setTool("select");
      } else if (key === "t") {
        core.setTool("text");
      } else if (key === "h") {
        core.setTool("highlight");
      } else if (key === "d") {
        core.setTool("pen");
      }
    });
  }

  function enhanceSetTool(baseSetTool) {
    return function wrappedSetTool(next) {
      baseSetTool(next);
      document.querySelectorAll(".tool").forEach((btn) => {
        const active = btn.dataset.tool === next;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    };
  }

  resetProgress();
  window.addEventListener("pageshow", () => resetProgress());

  return {
    setProgress,
    resetProgress,
    initTheme,
    initVersionLabel,
    recordRecentFile,
    renderRecentFiles,
    recordSuccessfulExport,
    initReviewUi,
    initMoreMenu,
    initShortcuts,
    enhanceSetTool,
    toggleMoreMenu,
    openStoreReview,
  };
})();