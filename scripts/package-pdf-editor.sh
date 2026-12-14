#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
EDITOR="$ROOT/pdf-editor"
DIST="$ROOT/dist"
VERSION="$(node -pe "JSON.parse(require('fs').readFileSync('$EDITOR/manifest.json','utf8')).version")"
OUT="$DIST/pdf-editor-v${VERSION}.zip"
mkdir -p "$DIST"
(
  cd "$EDITOR"
  zip -r "$OUT" . -x '*.DS_Store' -q
)
echo "Wrote $OUT"