#!/usr/bin/env node
/**
 * Ensures every <button id="..."> in editor/index.html is wired in editor/*.js
 */
const fs = require("fs");
const path = require("path");

const editorDir = path.join(__dirname, "..", "pdf-editor", "editor");
const html = fs.readFileSync(path.join(editorDir, "index.html"), "utf8");
const jsSources = fs
  .readdirSync(editorDir)
  .filter((f) => f.endsWith(".js"))
  .map((f) => fs.readFileSync(path.join(editorDir, f), "utf8"))
  .join("\n");

const buttonIds = [...html.matchAll(/<button[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
const toolButtonsWithoutId = [...html.matchAll(/<button(?![^>]*\sid=)[^>]*class="[^"]*tool/g)].length;

function isWired(id) {
  return (
    jsSources.includes(`getElementById("${id}")`) ||
    jsSources.includes(`getElementById('${id}')`) ||
    jsSources.includes(`$("#${id}")`) ||
    jsSources.includes(`$('#${id}')`) ||
    jsSources.includes(`$("${id}")`) ||
    jsSources.includes(`$('${id}')`)
  );
}

const missing = buttonIds.filter((id) => !isWired(id));
if (missing.length) {
  console.error("PDF Editor buttons missing click handlers in editor/*.js:");
  for (const id of missing) console.error("  -", id);
  process.exit(1);
}

if (toolButtonsWithoutId < 1) {
  console.error("Expected .tool buttons to be wired via querySelectorAll in app.js");
  process.exit(1);
}
if (!/querySelectorAll\(["']\.tool["']\)/.test(jsSources)) {
  console.error("Missing document.querySelectorAll('.tool') wiring in app.js");
  process.exit(1);
}

const footerLink = "leave-review";
if (!jsSources.includes(footerLink)) {
  console.error("Missing handler for footer link #leave-review");
  process.exit(1);
}

console.log(`button check OK (${buttonIds.length} buttons, ${toolButtonsWithoutId} .tool buttons)`);