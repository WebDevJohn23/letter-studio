// /workspace/scratch/bcb80a6dc56a/esa-letter-studio/editor.js

"use strict";
let editorRange = null,
  draggedChip = null,
  templateEditing = false;
function fieldChip(key) {
  const s = document.createElement("span");
  s.className = "field-chip";
  s.dataset.variable = key;
  s.contentEditable = "false";
  s.draggable = true;
  s.textContent = fieldLabels[key];
  s.title = "Drag to move " + fieldLabels[key].toLowerCase();
  return s;
}
// Rebuild only supported markup so pasted or saved templates cannot execute code.
function safeTemplate(html) {
  const parsed = new DOMParser().parseFromString(html, "text/html"),
    out = document.createElement("div");
  const allowed = new Set([
    "P",
    "DIV",
    "BR",
    "STRONG",
    "B",
    "EM",
    "I",
    "UL",
    "OL",
    "LI",
  ]);
  function copy(n, parent) {
    if (n.nodeType === 3) {
      parent.append(document.createTextNode(n.textContent));
      return;
    }
    if (n.nodeType !== 1) return;
    if (
      ["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG", "MATH"].includes(n.tagName)
    )
      return;
    const key = n.getAttribute("data-variable");
    if (key && Object.hasOwn(fieldLabels, key)) {
      parent.append(fieldChip(key));
      return;
    }
    let target = parent;
    if (allowed.has(n.tagName)) {
      target = document.createElement(n.tagName.toLowerCase());
      parent.append(target);
    }
    for (const child of n.childNodes) copy(child, target);
  }
  for (const n of parsed.body.childNodes) copy(n, out);
  return out;
}
function legacyTemplate(body) {
  const holder = document.createElement("div");
  for (const paragraph of body.split(/\n\s*\n/)) {
    const p = document.createElement("p");
    for (const part of paragraph.split(/(\[[a-z_]+\])/g)) {
      const key = part.slice(1, -1);
      if (/^\[[a-z_]+\]$/.test(part) && Object.hasOwn(fieldLabels, key))
        p.append(fieldChip(key));
      else {
        part.split("\n").forEach((line, i) => {
          if (i) p.append(document.createElement("br"));
          p.append(document.createTextNode(line));
        });
      }
    }
    holder.append(p);
  }
  return holder;
}
function templateDOM(t) {
  return typeof t.html === "string"
    ? safeTemplate(t.html)
    : legacyTemplate(t.body || "");
}
function renderTemplate(t) {
  const tree = templateDOM(t);
  tree.querySelectorAll("[data-variable]").forEach((chip) => {
    const tmp = document.createElement("template");
    tmp.innerHTML = token(chip.dataset.variable);
    chip.replaceWith(tmp.content);
  });
  return tree.innerHTML;
}
function loadTemplateEditor() {
  const ed = document.getElementById("template-body");
  ed.replaceChildren(...templateDOM(templates[active]).childNodes);
  editorRange = null;
}
function saveTemplateEdit() {
  templates[active] = {
    name: "ESA recommendation",
    html: safeTemplate(document.getElementById("template-body").innerHTML)
      .innerHTML,
  };
  render();
  saveTemplates();
}
function rememberCaret() {
  const ed = document.getElementById("template-body"),
    sel = window.getSelection();
  if (
    sel?.rangeCount &&
    ed.contains(sel.anchorNode) &&
    ed.contains(sel.focusNode)
  )
    editorRange = sel.getRangeAt(0).cloneRange();
}
function placeCaret() {
  const ed = document.getElementById("template-body");
  ed.focus();
  let range = editorRange;
  if (
    !range ||
    !ed.contains(range.startContainer) ||
    !ed.contains(range.endContainer)
  ) {
    range = document.createRange();
    range.selectNodeContents(ed);
    range.collapse(false);
  }
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  return range;
}
function insertField(key, range = null) {
  if (!templateEditing || !Object.hasOwn(fieldLabels, key)) return;
  if (range) editorRange = range;
  placeCaret();
  const chip = fieldChip(key);
  if (document.execCommand) {
    document.execCommand("insertHTML", false, chip.outerHTML);
  } else {
    const r = window.getSelection().getRangeAt(0);
    r.deleteContents();
    r.insertNode(chip);
    r.setStartAfter(chip);
    r.collapse(true);
  }
  rememberCaret();
  saveTemplateEdit();
}
function dropRange(e) {
  const ed = document.getElementById("template-body");
  let range = null;
  if (document.caretPositionFromPoint) {
    const pos = document.caretPositionFromPoint(e.clientX, e.clientY);
    if (pos) {
      range = document.createRange();
      range.setStart(pos.offsetNode, pos.offset);
      range.collapse(true);
    }
  } else if (document.caretRangeFromPoint)
    range = document.caretRangeFromPoint(e.clientX, e.clientY);
  if (!range || !ed.contains(range.startContainer)) return null;
  const parent =
    range.startContainer.nodeType === 1
      ? range.startContainer
      : range.startContainer.parentElement;
  const chip = parent.closest?.("[data-variable]");
  if (chip) {
    range.setStartAfter(chip);
    range.collapse(true);
  }
  return range;
}
function initializeTemplateEditor() {
  const ed = document.getElementById("template-body"),
    toggle = document.getElementById("edit-template"),
    palette = document.getElementById("field-palette");
  for (const [key, label] of Object.entries(fieldLabels)) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.dataset.insertVariable = key;
    b.draggable = true;
    b.onmousedown = () => rememberCaret();
    b.onclick = () => insertField(key);
    palette.append(b);
  }
  toggle.onclick = () => {
    templateEditing = !templateEditing;
    toggle.textContent = templateEditing ? "Done editing" : "Edit template";
    toggle.setAttribute("aria-pressed", String(templateEditing));
    ed.contentEditable = String(templateEditing);
    ed.setAttribute("aria-readonly", String(!templateEditing));
    document.getElementById("editor-tools").hidden = !templateEditing;
    document.getElementById("restore").hidden = !templateEditing;
    if (templateEditing) placeCaret();
    else {
      saveTemplateEdit();
      editorRange = null;
    }
  };
  document.addEventListener("selectionchange", rememberCaret);
  ed.addEventListener("keyup", rememberCaret);
  ed.addEventListener("mouseup", rememberCaret);
  ed.addEventListener("input", saveTemplateEdit);
  document.querySelectorAll("[data-format]").forEach((b) => {
    b.onmousedown = (e) => {
      e.preventDefault();
      rememberCaret();
    };
    b.onclick = () => {
      if (!templateEditing) return;
      placeCaret();
      document.execCommand(b.dataset.format, false, null);
      rememberCaret();
      saveTemplateEdit();
    };
  });
  document.addEventListener("dragstart", (e) => {
    const source = e.target.closest("[data-insert-variable],[data-variable]");
    if (!source) return;
    if (!templateEditing) {
      e.preventDefault();
      return;
    }
    const key = source.dataset.insertVariable || source.dataset.variable;
    e.dataTransfer.setData("application/x-letter-field", key);
    e.dataTransfer.setData("text/plain", fieldLabels[key]);
    draggedChip = source.matches("[data-variable]") ? source : null;
    e.dataTransfer.effectAllowed = draggedChip ? "move" : "copy";
  });
  document.addEventListener("dragend", () => {
    draggedChip = null;
    ed.classList.remove("drag-over");
  });
  ed.addEventListener("dragover", (e) => {
    if (
      templateEditing &&
      Array.from(e.dataTransfer.types).includes("application/x-letter-field")
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = draggedChip ? "move" : "copy";
      ed.classList.add("drag-over");
    }
  });
  ed.addEventListener("dragleave", () => ed.classList.remove("drag-over"));
  ed.addEventListener("drop", (e) => {
    e.preventDefault();
    ed.classList.remove("drag-over");
    if (!templateEditing) return;
    const key = e.dataTransfer.getData("application/x-letter-field");
    if (!Object.hasOwn(fieldLabels, key)) return;
    const range = dropRange(e);
    if (!range) return;
    if (draggedChip && ed.contains(draggedChip)) {
      if (draggedChip.contains(range.startContainer)) return;
      const chip = draggedChip;
      range.insertNode(chip);
      range.setStartAfter(chip);
      range.collapse(true);
      editorRange = range;
      placeCaret();
      rememberCaret();
      saveTemplateEdit();
    } else insertField(key, range);
    draggedChip = null;
  });
  ed.addEventListener("paste", (e) => {
    e.preventDefault();
    if (!templateEditing) return;
    placeCaret();
    const html = e.clipboardData.getData("text/html");
    const content = html
      ? safeTemplate(html).innerHTML
      : esc(e.clipboardData.getData("text/plain")).replace(/\n/g, "<br>");
    document.execCommand("insertHTML", false, content);
    rememberCaret();
    saveTemplateEdit();
  });
}
