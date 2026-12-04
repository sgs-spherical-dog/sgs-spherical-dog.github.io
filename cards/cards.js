"use strict";

const collection = document.querySelector(".cards-page");
const {edition, source} = collection.dataset;
const isTextEdition = edition === "文字版";
const search = document.querySelector("#search");
const faction = document.querySelector("#faction");
const status = document.querySelector("#status");
const filterMenus = [faction, status];
const summary = document.querySelector("#summary");
const table = document.querySelector("#table-wrapper");
const body = document.querySelector("#cards");
const pagination = document.querySelector("#pagination");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const pageNumber = document.querySelector("#page-number");
const dialog = document.querySelector("#preview");
const previewTitle = dialog?.querySelector("#preview-title");
const previewImage = dialog?.querySelector("#preview-image");
const previewPrevious = dialog?.querySelector("#preview-previous");
const previewNext = dialog?.querySelector("#preview-next");
const pageSize = isTextEdition ? 12 : 24;
const fold = value => value.normalize("NFKC").toLowerCase();
const plainText = parts => parts.map(part => part.text).join("");

let records = [];
let filteredRecords = [];
let page = 0;
let previewRows = [];
let previewIndex = 0;

function artFrame([atlas, column, row, rows], title, eager = false) {
  const frame = document.createElement("span");
  frame.className = "art-frame";
  const image = document.createElement("img");
  image.src = "atlases/" + String(atlas).padStart(2, "0") + ".webp";
  image.alt = title;
  image.loading = eager ? "eager" : "lazy";
  image.decoding = "async";
  image.style.width = "400%";
  image.style.height = rows * 100 + "%";
  image.style.left = -column * 100 + "%";
  image.style.top = -row * 100 + "%";
  frame.append(image);
  return frame;
}

function artTitle(record, label, images, index) {
  const noteLabel = label === "备注图" && record.noteImageLabels?.[index];
  if (noteLabel) return noteLabel;
  return record.name + label + (images.length > 1 ? " " + (index + 1) : "");
}

function showPreview(coords, title) {
  previewTitle.textContent = title;
  previewImage.replaceChildren(artFrame(coords, title, true));
  previewPrevious.disabled = previewIndex === 0;
  previewNext.disabled = previewIndex === previewRows.length - 1;
}

function openPreview(record, coords, title) {
  previewRows = filteredRecords.filter(row => row.images?.length || row.noteImages?.length);
  previewIndex = previewRows.indexOf(record);
  showPreview(coords, title);
  dialog.showModal();
}

function movePreview(delta) {
  const nextIndex = previewIndex + delta;
  const record = previewRows[nextIndex];
  if (!record) return;
  previewIndex = nextIndex;
  const hasCard = Boolean(record.images?.length);
  const images = hasCard ? record.images : record.noteImages;
  showPreview(images[0], artTitle(record, hasCard ? "卡图" : "备注图", images, 0));
}

function renderArt(cell, record, images, label) {
  if (!images?.length) return;
  const art = document.createElement("div");
  art.className = "art-grid";
  images.forEach((coords, index) => {
    const title = artTitle(record, label, images, index);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "art-button";
    button.setAttribute("aria-label", "放大" + title);
    button.append(artFrame(coords, title));
    button.addEventListener("click", () => openPreview(record, coords, title));
    if (label === "备注图" && record.noteImageLabels?.[index]?.startsWith("异画：")) {
      const item = document.createElement("div");
      item.className = "labeled-art";
      const prefix = document.createElement("span");
      prefix.textContent = "异画：";
      item.append(prefix, button);
      art.append(item);
    } else {
      art.append(button);
    }
  });
  cell.append(art);
}

function renderRichText(cell, parts) {
  for (const part of parts) {
    const span = document.createElement(part.bold ? "strong" : "span");
    span.textContent = part.text;
    if (part.italic) span.style.fontStyle = "italic";
    if (part.underline) span.style.textDecoration = "underline";
    if (part.color) span.style.color = part.color;
    if (part.kai) span.className = "kai";
    cell.append(span);
  }
}

function renderRow(record) {
  const row = document.createElement("tr");
  const id = row.insertCell();
  id.className = "code";
  id.textContent = record.code;
  const side = row.insertCell();
  side.className = "faction";
  side.textContent = record.faction;
  const name = document.createElement("th");
  name.scope = "row";
  name.textContent = record.name;
  row.append(name);

  const mainCell = row.insertCell();
  if (isTextEdition) {
    mainCell.className = "skills";
    renderRichText(mainCell, record.skills);
  } else {
    mainCell.className = "art-cell";
    renderArt(mainCell, record, record.images, "卡图");
  }

  const state = document.createElement("span");
  state.className = "state";
  state.textContent = record.status;
  if (record.color) {
    state.style.setProperty("--state-color", "#" + record.color);
    row.style.setProperty("--row-color", "#" + record.color);
  }
  const stateCell = row.insertCell();
  stateCell.className = "state-cell";
  stateCell.append(state);
  const note = row.insertCell();
  note.className = "note";
  renderRichText(note, record.note);
  renderArt(note, record, record.noteImages, "备注图");
  if (isTextEdition) {
    // Preserve table semantics when narrow layouts display rows as grids.
    row.setAttribute("role", "row");
    for (const cell of row.cells) {
      cell.setAttribute("role", cell === name ? "rowheader" : "cell");
    }
  }
  return row;
}

function setFilterChoices(menu, values) {
  const choices = menu.querySelector("[data-choices]");
  for (const value of values) {
    const option = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = value;
    option.append(checkbox, value);
    choices.append(option);
  }
}

function selectedValues(menu) {
  const values = Array.from(menu.querySelectorAll("input:checked"), input => input.value);
  const label = menu.querySelector("summary span");
  label.textContent = values.length > 1 ? `已选 ${values.length} 项` : values[0] ?? menu.dataset.default;
  menu.querySelector(".clear-filter").disabled = values.length === 0;
  return new Set(values);
}

function render() {
  const query = fold(search.value.trim());
  const factions = selectedValues(faction);
  const statuses = selectedValues(status);
  filteredRecords = records.filter(record => (!factions.size || factions.has(record.faction)) &&
    (!statuses.size || statuses.has(record.status)) && record.search.includes(query));
  const pageCount = Math.ceil(filteredRecords.length / pageSize);
  page = Math.min(page, Math.max(0, pageCount - 1));
  body.replaceChildren(...filteredRecords.slice(page * pageSize, (page + 1) * pageSize).map(renderRow));
  table.hidden = filteredRecords.length === 0;
  pagination.hidden = pageCount < 2;
  summary.textContent = filteredRecords.length ? "共 " + filteredRecords.length + " 条记录" : "没有符合条件的记录";
  pageNumber.textContent = (page + 1) + " / " + pageCount;
  previous.disabled = page === 0;
  next.disabled = page + 1 >= pageCount;
}

function reset() {
  page = 0;
  render();
}

search.addEventListener("input", reset);
for (const menu of filterMenus) {
  menu.addEventListener("change", reset);
  menu.querySelector(".clear-filter").addEventListener("click", () => {
    for (const input of menu.querySelectorAll("input:checked")) input.checked = false;
    reset();
    menu.querySelector("summary").focus();
  });
}
document.addEventListener("click", event => {
  for (const menu of filterMenus) {
    if (!menu.contains(event.target)) menu.open = false;
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || dialog?.open) return;
  const open = filterMenus.find(menu => menu.open);
  if (open) {
    open.open = false;
    open.querySelector("summary").focus();
  }
});
document.querySelector("#filters").addEventListener("submit", event => {
  event.preventDefault();
  reset();
});
function turnPage(delta) {
  page += delta;
  render();
  if (isTextEdition) summary.focus();
}

previous.addEventListener("click", () => turnPage(-1));
next.addEventListener("click", () => turnPage(1));

if (dialog) {
  previewPrevious.addEventListener("click", () => movePreview(-1));
  previewNext.addEventListener("click", () => movePreview(1));
  document.addEventListener("keydown", event => {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      movePreview(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
}

fetch(source, {cache: "no-cache"}).then(response => {
  if (!response.ok) throw new Error("Unable to load roster");
  return response.json();
}).then(data => {
  records = data.map(record => ({...record, search: fold([
    record.code, record.name, record.faction, plainText(record.skills ?? []), plainText(record.note),
    ...(record.noteImageLabels ?? []),
  ].join(" "))}));
  setFilterChoices(faction, new Set(records.map(record => record.faction)));
  setFilterChoices(status, new Set(records.map(record => record.status)));
  render();
}).catch(() => { summary.textContent = edition + "加载失败，请刷新页面重试。"; });
