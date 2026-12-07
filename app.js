// /workspace/scratch/bcb80a6dc56a/esa-letter-studio/app.js

"use strict";
const $ = (s) => document.querySelector(s);
const stateNames =
  "AL:Alabama|AK:Alaska|AZ:Arizona|AR:Arkansas|CA:California|CO:Colorado|CT:Connecticut|DE:Delaware|DC:District of Columbia|FL:Florida|GA:Georgia|HI:Hawaii|ID:Idaho|IL:Illinois|IN:Indiana|IA:Iowa|KS:Kansas|KY:Kentucky|LA:Louisiana|ME:Maine|MD:Maryland|MA:Massachusetts|MI:Michigan|MN:Minnesota|MS:Mississippi|MO:Missouri|MT:Montana|NE:Nebraska|NV:Nevada|NH:New Hampshire|NJ:New Jersey|NM:New Mexico|NY:New York|NC:North Carolina|ND:North Dakota|OH:Ohio|OK:Oklahoma|OR:Oregon|PA:Pennsylvania|RI:Rhode Island|SC:South Carolina|SD:South Dakota|TN:Tennessee|TX:Texas|UT:Utah|VT:Vermont|VA:Virginia|WA:Washington|WV:West Virginia|WI:Wisconsin|WY:Wyoming"
    .split("|")
    .map((x) => x.split(":"));
const fields = {
  first: ["First name", true],
  last: ["Last name"],
  letterDate: ["Letter date", true, "date"],
  treatmentDate: ["Treatment start", true, "date"],
  petName: ["Animal name", true],
  animal: ["Animal type", true, animals],
  breed: ["Breed", false, () => breeds[values.animal] || ["Unknown", "Other"]],
  breed2: [
    "Second breed",
    false,
    () =>
      (breeds[values.animal] || ["Other"]).filter(
        (x) => !["Mixed breed", "Unknown"].includes(x),
      ),
  ],
  color: ["Color / pattern", false, colors],
  age: ["Age", false, "number"],
  ageUnit: ["Age unit", false, ["Years", "Months", "Weeks"]],
  provider: ["Provider name", true],
  credentials: [
    "Credentials",
    true,
    [
      "LCSW",
      "LICSW",
      "LCMHC",
      "LPC",
      "LPCC",
      "LMHC",
      "LMFT",
      "PsyD",
      "PhD",
      "MD",
      "DO",
      "PMHNP-BC",
      "Other",
    ],
  ],
  address: ["Street / suite", true],
  city: ["City", true],
  region: ["State", true, stateNames.map((x) => x.join(" · "))],
  zip: ["ZIP", true],
  phone: ["Phone", true, "tel"],
};
const patientKeys = ["first", "last", "letterDate", "treatmentDate"],
  animalKeys = ["petName", "animal"],
  extraKeys = ["breed", "breed2", "color", "age", "ageUnit"],
  providerKeys = [
    "provider",
    "credentials",
    "address",
    "city",
    "region",
    "zip",
    "phone",
  ];
let values = {},
  logo = "",
  templates = [],
  active = 0;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const defaultBody = `To Whom It May Concern:

I am writing on behalf of [patient_name], who has been under my care since [treatment_start]. I am a licensed mental health professional, and I have been working with this individual as part of ongoing treatment.

[patient_first_name] has been diagnosed with a mental health condition that substantially impacts daily functioning and emotional well-being. As part of the treatment plan, I have recommended the presence of an emotional support animal. The animal provides comfort, emotional stability, and support that helps reduce symptoms associated with this condition. This emotional support [animal_type] plays a meaningful role in improving overall functioning and quality of life.

Because of this therapeutic need, I am requesting that [patient_name] be allowed to keep the emotional support [animal_type], [animal_name][animal_description], in the residence. The presence of this animal is not simply a personal preference but a medically recommended support that contributes to emotional regulation, stability, and mental health.

This recommendation is made in accordance with my professional judgment and knowledge of the client’s clinical needs. If additional verification is required, I may be contacted at the information listed above.`;
const tagKeys = {
  patient_name: ["first", "last"],
  patient_first_name: ["first"],
  patient_first_name_possessive: ["first"],
  treatment_start: ["treatmentDate"],
  letter_date: ["letterDate"],
  animal_type: ["animal"],
  animal_name: ["petName"],
  animal_description: extraKeys,
  animal_breed: ["breed", "breed2"],
  animal_color: ["color"],
  animal_age: ["age", "ageUnit"],
  provider_name: ["provider"],
  provider_credentials: ["credentials"],
};
const fieldLabels = {
  patient_name: "Patient full name",
  patient_first_name: "Patient first name",
  patient_first_name_possessive: "Patient first name’s",
  treatment_start: "Treatment start date",
  letter_date: "Letter date",
  animal_type: "Animal type",
  animal_name: "Animal name",
  animal_description: "Animal description",
  animal_breed: "Animal breed",
  animal_color: "Animal color",
  animal_age: "Animal age",
  provider_name: "Provider name",
  provider_credentials: "Provider credentials",
};
const clean = (x) => (x || "").trim();
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function dateText(x) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return "";
  const [y, m, d] = x.split("-").map(Number),
    v = new Date(y, m - 1, d);
  return v.getFullYear() === y && v.getMonth() === m - 1 && v.getDate() === d
    ? v.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";
}
function breedText() {
  const a = clean(values.breed),
    b = clean(values.breed2);
  return values.mixed
    ? [a === "Mixed breed" || a === "Unknown" ? "" : a, b]
        .filter(Boolean)
        .join(" / ") + (a || b ? " mix" : "mixed breed")
    : a;
}
function ageText() {
  return values.age !== "" && values.age !== undefined
    ? `${values.age} ${(values.ageUnit || "Years").toLowerCase().replace(Number(values.age) === 1 ? /s$/ : /$^/, "")} old`
    : "";
}
function tagValue(t) {
  const first = clean(values.first);
  return {
    patient_name: [first, clean(values.last)].filter(Boolean).join(" "),
    patient_first_name: first,
    patient_first_name_possessive: first ? first + "’s" : "",
    treatment_start: dateText(values.treatmentDate),
    letter_date: dateText(values.letterDate),
    animal_type: clean(values.animal).toLowerCase(),
    animal_name: clean(values.petName),
    animal_description: values.animal
      ? [breedText(), clean(values.color).toLowerCase(), ageText()]
          .filter(Boolean)
          .map((x) => ", " + x)
          .join("")
      : "",
    animal_breed: breedText(),
    animal_color: clean(values.color).toLowerCase(),
    animal_age: ageText(),
    provider_name: clean(values.provider),
    provider_credentials: clean(values.credentials),
  }[t];
}
function options(k) {
  const o = fields[k][2];
  return typeof o === "function" ? o() : Array.isArray(o) ? o : null;
}
function row(k, prefix = "field") {
  const [name, required, type] = fields[k],
    list = options(k);
  return `<div class="field"><label for="${prefix}-${k}">${name}${required ? " <b>*</b>" : ""}</label><div class="input-wrap"><input id="${prefix}-${k}" aria-describedby="${prefix}-${k}-error" data-field="${k}" ${required ? "required" : ""} type="${list ? "text" : type || "text"}" ${list ? 'role="combobox" aria-expanded="false" aria-autocomplete="list"' : ""} ${type === "number" ? 'min="0" max="100" step="1"' : ""} autocomplete="off" value="${esc(values[k] || "")}">${list ? '<button type="button" class="dropdown" aria-label="Show choices">⌄</button><div class="choices" hidden></div>' : ""}</div><span class="field-error" id="${prefix}-${k}-error" aria-live="polite"></span></div>`;
}
function buildForms() {
  $("#letter-form").innerHTML =
    "<h2><span>01</span> Patient</h2>" +
    patientKeys.map((k) => row(k)).join("") +
    "<h2><span>02</span> Animal</h2>" +
    animalKeys.map((k) => row(k)).join("") +
    '<div id="animal-extras" ' +
    (values.animal ? "" : "hidden") +
    ">" +
    row("breed") +
    '<label class="check-row"><input type="checkbox" id="mixed" ' +
    (values.mixed ? "checked" : "") +
    "> Mixed breed</label><div " +
    (values.mixed ? "" : "hidden") +
    ">" +
    row("breed2") +
    "</div>" +
    ["color", "age", "ageUnit"].map((k) => row(k)).join("") +
    "</div>";
  $("#provider-form").innerHTML = providerKeys.map((k) => row(k)).join("");
}
function menu(input, all = false) {
  document.querySelectorAll(".choices").forEach((x) => (x.hidden = true));
  const k = input.dataset.field,
    list = options(k);
  if (!list) return;
  const box = input.parentElement.querySelector(".choices");
  const q = all ? "" : input.value.toLowerCase();
  const hits = list.filter((x) => x.toLowerCase().includes(q) || x === "Other");
  box.replaceChildren();
  hits.forEach((x) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = x;
    b.onmousedown = (e) => e.preventDefault();
    b.onclick = () => {
      input.value = x === "Other" ? "" : x;
      values[k] = input.value;
      input.dataset.custom = x === "Other" ? "true" : "";
      if (x === "Other") {
        input.placeholder = "Enter custom value";
        input.focus();
      }
      changed(k);
      box.hidden = true;
      input.setAttribute("aria-expanded", "false");
    };
    box.append(b);
  });
  box.hidden = false;
  input.setAttribute("aria-expanded", "true");
}
function changeTab(tab) {
  $("#letter-view").hidden = tab !== "letter";
  $("#setup-view").hidden = tab !== "setup";
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
}
function token(t) {
  const v = tagValue(t);
  if (t === "animal_description" && !v) return "";
  return `<span class="token ${v ? "" : "empty"}" data-tag="${t}" tabindex="0">${esc(v || fieldLabels[t])}</span>`;
}
function render() {
  const paragraphs = renderTemplate(templates[active]);
  const name = [clean(values.provider), clean(values.credentials)]
    .filter(Boolean)
    .join(", ");
  const region = clean(values.region).split(" · ")[0];
  $("#paper").innerHTML =
    `<div class="letter-heading"><div class="letter-provider"><strong>${token("provider_name")}, ${token("provider_credentials")}</strong><br>${esc(values.address || "[Street / suite]")}<br>${esc([values.city, region].filter(Boolean).join(", "))} ${esc(values.zip || "")}<br>${esc(values.phone || "[Phone]")}</div>${logo ? `<img class="letter-logo" src="${logo}" alt="Practice logo">` : ""}</div><div class="letter-date">${token("letter_date")}</div>${paragraphs}<section class="signature-block"><p>Signed,</p>${$("#signature").checked ? `<div class="typed-signature ${$("#signature-font").value}">${esc(name)}</div>` : '<div class="signature-line"></div>'}<strong>${esc(name)}</strong></section>`;
  $("#signature-sample").textContent = name || "Your name, credentials";
  $("#signature-sample").className =
    "typed-signature " + $("#signature-font").value;
}
function changed(k) {
  if (k === "animal") {
    for (const x of extraKeys) values[x] = "";
    values.mixed = false;
    buildForms();
  }
  if (k === "age" && !values.ageUnit) values.ageUnit = "Years";
  if (k === "breed" && values.breed === "Mixed breed") {
    values.mixed = true;
    buildForms();
  }
  render();
  saveProvider();
}
function notice(s) {
  $("#status").textContent = s;
}
function saveProvider() {
  if (!$("#remember").checked) return;
  try {
    localStorage.setItem(
      "letter-studio-provider",
      JSON.stringify({
        fields: Object.fromEntries(
          providerKeys.map((k) => [k, values[k] || ""]),
        ),
        logo,
        signature: $("#signature").checked,
        font: $("#signature-font").value,
      }),
    );
  } catch {
    notice("Provider settings could not be saved in this browser.");
  }
}
function saveTemplates() {
  if (!$("#remember-templates").checked) return;
  try {
    localStorage.setItem("letter-studio-templates", JSON.stringify(templates));
  } catch {
    notice("Templates could not be saved.");
  }
}
function selectTemplate() {
  const s = $("#active-template");
  s.innerHTML = "<option>ESA recommendation</option>";
  loadTemplateEditor();
  render();
}
function phoneParts(raw) {
  const match = raw.trim().match(/^(.*?)(?:\s*(?:ext\.?|x|#)\s*(\d{1,6}))?$/i);
  if (!match || !/^\+?[\d\s().-]+$/.test(match[1])) return null;
  let digits = match[1].replace(/\D/g, "");
  if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
  return digits.length === 10 ? { digits, extension: match[2] || "" } : null;
}
function formatPhone(raw) {
  const p = phoneParts(raw);
  return p
    ? `(${p.digits.slice(0, 3)}) ${p.digits.slice(3, 6)}-${p.digits.slice(6)}${p.extension ? " ext. " + p.extension : ""}`
    : raw;
}
function fieldError(k) {
  const [name, required, type] = fields[k],
    v = clean(String(values[k] ?? ""));
  if (required && !v) return "Enter " + name.toLowerCase() + ".";
  if (type === "date" && v && !dateText(v)) return "Enter a valid date.";
  if (k === "region" && v && !options(k).includes(v))
    return "Choose a state from the list.";
  if (k === "zip" && v && !/^\d{5}(-\d{4})?$/.test(v))
    return "Use 12345 or 12345-6789.";
  if (k === "phone" && v && !phoneParts(v))
    return "Enter 10 digits, or 1 followed by 10 digits. An extension is allowed.";
  if (
    k === "age" &&
    v &&
    (!Number.isInteger(Number(v)) || Number(v) < 0 || Number(v) > 100)
  )
    return "Enter a whole number from 0 to 100.";
  return "";
}
function showFieldError(input) {
  const msg = fieldError(input.dataset.field);
  input.setAttribute("aria-invalid", String(!!msg));
  input.closest(".field").querySelector(".field-error").textContent = msg;
  return msg;
}
function validate() {
  let firstError = null;
  for (const k of Object.keys(fields)) {
    if (extraKeys.includes(k) && !values.animal) continue;
    const input = $("#field-" + k);
    if (input && showFieldError(input) && !firstError) firstError = input;
  }
  if (firstError) {
    changeTab(
      providerKeys.includes(firstError.dataset.field) ? "setup" : "letter",
    );
    notice("Check the highlighted fields.");
    firstError.focus();
    return false;
  }
  if (!$("#template-body").textContent.trim()) {
    changeTab("setup");
    notice("The letter template needs wording before printing.");
    return false;
  }
  notice("");
  return true;
}
values.letterDate = today();
templates = [{ name: "ESA recommendation", body: defaultBody }];
try {
  const p = JSON.parse(
    localStorage.getItem("letter-studio-provider") || "null",
  );
  if (p) {
    providerKeys.forEach((k) => {
      if (typeof p.fields?.[k] === "string") values[k] = p.fields[k];
    });
    if (/^data:image\/(png|jpeg|webp);base64,/.test(p.logo || ""))
      logo = p.logo;
    $("#signature").checked = !!p.signature;
    if (["script", "hand", "formal"].includes(p.font))
      $("#signature-font").value = p.font;
    $("#remember").checked = true;
  }
  const t = JSON.parse(
    localStorage.getItem("letter-studio-templates") || "null",
  );
  if (
    Array.isArray(t) &&
    t.length &&
    t.every(
      (x) =>
        typeof x.name === "string" &&
        (typeof x.body === "string" || typeof x.html === "string"),
    )
  ) {
    templates = [t.find((x) => x.name === "ESA recommendation") || t[0]];
    $("#remember-templates").checked = true;
  }
} catch {
  notice("Saved settings could not be loaded.");
}
buildForms();
selectTemplate();
$("#signature-options").hidden = !$("#signature").checked;

document
  .querySelectorAll("[data-tab]")
  .forEach((b) => (b.onclick = () => changeTab(b.dataset.tab)));
document.addEventListener("input", (e) => {
  const k = e.target.dataset.field;
  if (k) {
    values[k] = e.target.value;
    if (k === "animal") {
      render();
      menu(e.target);
    } else {
      changed(k);
      if (options(k) && document.contains(e.target)) menu(e.target);
    }
  }
});
document.addEventListener("click", (e) => {
  if (e.target.closest(".dropdown"))
    menu(e.target.closest(".input-wrap").querySelector("input"), true);
  else if (!e.target.closest(".input-wrap"))
    document.querySelectorAll(".choices").forEach((x) => (x.hidden = true));
  const tokenEl = e.target.closest("[data-tag]");
  if (tokenEl) {
    const keys = tagKeys[tokenEl.dataset.tag];
    $("#detail-fields").innerHTML = keys.map((k) => row(k, "dialog")).join("");
    $("#detail-editor").showModal();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.target.matches("[data-tag]") && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    e.target.click();
  }
  if (
    e.target.dataset.field &&
    options(e.target.dataset.field) &&
    e.key === "ArrowDown"
  ) {
    e.preventDefault();
    menu(e.target, true);
    e.target.parentElement.querySelector(".choices button")?.focus();
  }
  if (
    e.target.closest(".choices") &&
    ["ArrowDown", "ArrowUp"].includes(e.key)
  ) {
    e.preventDefault();
    (e.key === "ArrowDown"
      ? e.target.nextElementSibling
      : e.target.previousElementSibling
    )?.focus();
  }
});
$("#detail-editor").addEventListener("close", () => {
  buildForms();
  render();
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.field === "animal") changed("animal");
  if (e.target.id === "mixed") {
    values.mixed = e.target.checked;
    if (!values.mixed) values.breed2 = "";
    buildForms();
    render();
  }
});
$("#signature").onchange = () => {
  $("#signature-options").hidden = !$("#signature").checked;
  render();
  saveProvider();
};
$("#signature-font").onchange = () => {
  render();
  saveProvider();
};
$("#remember").onchange = () => {
  if ($("#remember").checked) saveProvider();
  else
    try {
      localStorage.removeItem("letter-studio-provider");
    } catch {
      notice("Could not remove saved provider details.");
    }
};
$("#remember-templates").onchange = () => {
  if ($("#remember-templates").checked) saveTemplates();
  else
    try {
      localStorage.removeItem("letter-studio-templates");
    } catch {
      notice("Could not remove saved templates.");
    }
};
$("#logo").onchange = () => {
  const f = $("#logo").files[0];
  if (!f) return;
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
    f.size > 2 * 1024 * 1024
  ) {
    notice("Choose a PNG, JPG, or WebP logo smaller than 2 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    const im = new Image();
    try {
      im.src = reader.result;
      await im.decode();
      logo = reader.result;
      render();
      saveProvider();
    } catch {
      notice("This image could not be opened.");
    }
  };
  reader.readAsDataURL(f);
};
$("#remove-logo").onclick = () => {
  logo = "";
  $("#logo").value = "";
  render();
  saveProvider();
};
$("#restore").onclick = () => {
  if (confirm("Restore the original ESA wording?")) {
    templates[0] = { name: "ESA recommendation", body: defaultBody };
    selectTemplate();
    saveTemplates();
  }
};
$("#clear").onclick = () => {
  if (confirm("Clear patient and animal details?")) {
    for (const k of [...patientKeys, ...animalKeys, ...extraKeys])
      values[k] = "";
    values.mixed = false;
    values.letterDate = today();
    buildForms();
    render();
    notice("Letter details cleared.");
  }
};
$("#print").onclick = () => {
  if (validate()) {
    render();
    document.title = "Letter - " + tagValue("patient_name");
    window.print();
  }
};
$("#floating-print").onclick = () => $("#print").click();
$("#floating-clear").onclick = () => $("#clear").click();
if ("IntersectionObserver" in window)
  new IntersectionObserver(
    (e) => ($("#floating").hidden = e[0].isIntersecting),
  ).observe($(".toolbar"));
document
  .querySelectorAll("form:not([method=dialog])")
  .forEach((f) => (f.onsubmit = (e) => e.preventDefault()));

document.addEventListener("focusout", (e) => {
  const k = e.target.dataset.field;
  if (!k) return;
  if (k === "phone" && phoneParts(e.target.value)) {
    values[k] = formatPhone(e.target.value);
    e.target.value = values[k];
    render();
    saveProvider();
  }
  if (k === "zip") {
    values[k] = e.target.value.trim();
    e.target.value = values[k];
  }
  showFieldError(e.target);
});
initializeTemplateEditor();
