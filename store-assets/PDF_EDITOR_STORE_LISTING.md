# PDF Editor — Chrome Web Store assets

**Extension ID:** `ehbbjbfffobdkhambggpdclhjefgheab`  
**Dashboard:** [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole)

Use the **same red icon** for the extension package and the store listing so the toolbar, editor tab, and store page match.

| Asset | Path |
|-------|------|
| **Store icon (128×128, required)** | [`store-assets/pdf-editor/icons/pdf-editor-store-icon-128x128.png`](pdf-editor/icons/pdf-editor-store-icon-128x128.png) — same pixels as `pdf-editor/icons/icon128.png` |
| Promo / marquee source (512×512) | [`store-assets/pdf-editor/icons/pdf-editor-store-512.png`](pdf-editor/icons/pdf-editor-store-512.png) |
| Master (regenerate) | `pdf-editor/scripts/generate-icons.py` → `pdf-editor/icons/icon-master-512.png` |

## Regenerate icons

```bash
python3 pdf-editor/scripts/generate-icons.py
```

Then repackage: `./scripts/debug-pdf-editor.sh`