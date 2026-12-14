const PdfEditorForms = (() => {
  const values = new Map();
  let fields = [];

  async function scan(bytes) {
    fields = [];
    values.clear();
    const panel = document.getElementById("form-fields-panel");
    const list = document.getElementById("form-fields-list");
    if (!panel || !list) return;
    list.innerHTML = "";
    try {
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const form = doc.getForm();
      const found = form.getFields();
      if (!found.length) {
        panel.hidden = true;
        return;
      }
      panel.hidden = false;
      for (const field of found) {
        const name = field.getName();
        let value = "";
        try {
          value = form.getTextField(name).getText() || "";
        } catch {
          continue;
        }
        fields.push({ name });
        values.set(name, value);

        const row = document.createElement("div");
        row.className = "form-field-row";
        const label = document.createElement("label");
        label.textContent = name;
        const input = document.createElement("input");
        input.type = "text";
        input.value = value;
        input.addEventListener("input", () => {
          values.set(name, input.value);
        });
        row.appendChild(label);
        row.appendChild(input);
        list.appendChild(row);
      }
      if (!list.children.length) panel.hidden = true;
    } catch {
      panel.hidden = true;
    }
  }

  async function applyToPdfLibDocument(doc) {
    try {
      const form = doc.getForm();
      for (const [name, value] of values.entries()) {
        try {
          form.getTextField(name).setText(value || "");
        } catch {
          /* field missing */
        }
      }
      form.updateFieldAppearances();
    } catch {
      /* no form */
    }
  }

  return { scan, applyToPdfLibDocument, get values() { return values; } };
})();