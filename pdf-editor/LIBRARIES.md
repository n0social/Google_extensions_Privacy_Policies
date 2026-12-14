# Bundled libraries

| Library | Path | Recorded version | Notes |
|---------|------|------------------|--------|
| **PDF.js** | `lib/pdf.min.js`, `lib/pdf.worker.min.js` | Mozilla PDF.js **2023** bundle (see file license header) | Rendering / text extraction |
| **pdf-lib** | `lib/pdf-lib.min.js` | **1.17.x** lineage (minified UMD) | Save, rotate, page ops |
| **Dancing Script** | `assets/fonts/dancing-script-700.woff2` | Fontsource **5.2.8** / OFL | Offline signatures |

## Upgrade checklist

1. Replace `lib/*.min.js` from official releases.
2. Smoke-test: open PDF, edit text, sign, save, export, print.
3. Update this table and extension version in `manifest.json`.