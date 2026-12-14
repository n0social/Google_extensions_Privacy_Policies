#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPTS="$(cd "$(dirname "$0")" && pwd)"
EDITOR="$ROOT/pdf-editor"
cd "$EDITOR"
VERSION="$(node -pe "JSON.parse(require('fs').readFileSync('manifest.json','utf8')).version")"
node <<'NODE'
const fs = require('fs');
const path = require('path');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const required = [
  'manifest.json',
  'background.js',
  'lib/constants.js',
  'editor/index.html',
  'editor/app.js',
  'editor/ui-extras.js',
  'editor/signature-pad.js',
  'editor/page-sidebar.js',
  'editor/document-ops.js',
  'editor/form-fields.js',
  'editor/extract-pages.js',
  'lib/pdf.min.js',
  'lib/pdf.worker.min.js',
  'lib/pdf-lib.min.js',
  'assets/fonts/dancing-script-700.woff2',
  'privacy/index.html',
  'PRIVACY.md'
];
for (const rel of required) {
  if (!fs.existsSync(path.join(process.cwd(), rel))) {
    console.error('missing:', rel);
    process.exit(1);
  }
}
if (manifest.web_accessible_resources) {
  console.error('web_accessible_resources should be omitted (extension pages only)');
  process.exit(1);
}
NODE
node "$SCRIPTS/check-pdf-editor-buttons.js"
"$SCRIPTS/package-pdf-editor.sh"
ZIP="$ROOT/dist/pdf-editor-v${VERSION}.zip"
unzip -t "$ZIP" >/dev/null
echo "debug OK pdf-editor v${VERSION}"