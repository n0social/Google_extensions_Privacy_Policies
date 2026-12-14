const PdfEditorForms = (() => {
  /** @type {Map<string, string|boolean>} */
  const values = new Map();
  /** @type {{ name: string, type: 'text'|'checkbox'|'radio', options?: string[] }[]} */
  let fields = [];

  function detectField(form, name) {
    try {
      const tf = form.getTextField(name);
      return { type: "text", value: tf.getText() || "" };
    } catch {
      /* not text */
    }
    try {
      const cb = form.getCheckBox(name);
      return { type: "checkbox", value: cb.isChecked() };
    } catch {
      /* not checkbox */
    }
    try {
      const rg = form.getRadioGroup(name);
      const options = rg.getOptions();
      return { type: "radio", value: rg.getSelected() || options[0] || "", options };
    } catch {
      /* not radio */
    }
    return null;
  }

  function buildRow(meta) {
    const row = document.createElement("div");
    row.className = "form-field-row";
    const label = document.createElement("label");
    label.textContent = meta.name;

    if (meta.type === "text") {
      const input = document.createElement("input");
      input.type = "text";
      input.value = String(values.get(meta.name) ?? "");
      input.addEventListener("input", () => values.set(meta.name, input.value));
      row.appendChild(label);
      row.appendChild(input);
      return row;
    }

    if (meta.type === "checkbox") {
      const wrap = document.createElement("label");
      wrap.className = "form-check-row";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(values.get(meta.name));
      input.addEventListener("change", () => values.set(meta.name, input.checked));
      wrap.appendChild(input);
      wrap.appendChild(document.createTextNode(meta.name));
      row.appendChild(wrap);
      return row;
    }

    const select = document.createElement("select");
    for (const opt of meta.options || []) {
      const o = document.createElement("option");
      o.value = opt;
      o.textContent = opt;
      select.appendChild(o);
    }
    select.value = String(values.get(meta.name) ?? "");
    select.addEventListener("change", () => values.set(meta.name, select.value));
    label.textContent = `${meta.name} (radio)`;
    row.appendChild(label);
    row.appendChild(select);
    return row;
  }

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
      const seenRadio = new Set();

      if (!found.length) {
        panel.hidden = true;
        return;
      }

      for (const field of found) {
        const name = field.getName();
        const detected = detectField(form, name);
        if (!detected) continue;

        if (detected.type === "radio") {
          if (seenRadio.has(name)) continue;
          seenRadio.add(name);
        }

        fields.push({
          name,
          type: detected.type,
          options: detected.options,
        });
        values.set(name, detected.value);
        list.appendChild(buildRow(fields[fields.length - 1]));
      }

      panel.hidden = list.children.length === 0;
    } catch {
      panel.hidden = true;
    }
  }

  async function applyToPdfLibDocument(doc) {
    try {
      const form = doc.getForm();
      for (const meta of fields) {
        try {
          if (meta.type === "text") {
            form.getTextField(meta.name).setText(String(values.get(meta.name) || ""));
          } else if (meta.type === "checkbox") {
            const cb = form.getCheckBox(meta.name);
            if (values.get(meta.name)) cb.check();
            else cb.uncheck();
          } else if (meta.type === "radio") {
            const selected = String(values.get(meta.name) || "");
            if (selected) form.getRadioGroup(meta.name).select(selected);
          }
        } catch {
          /* field removed or unsupported */
        }
      }
      await Promise.race([
        Promise.resolve().then(() => form.updateFieldAppearances()),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error("appearance update timeout")), 8000);
        }),
      ]);
    } catch {
      /* no form or slow appearance update */
    }
  }

  return { scan, applyToPdfLibDocument };
})();