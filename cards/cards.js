"use strict";

const collection = document.querySelector(".cards-page");
const {edition, source} = collection.dataset;
const isTextEdition = edition === "文字版";
const search = document.querySelector("#search");
const faction = document.querySelector("#faction");
const status = document.querySelector("#status");
const summary = document.querySelector("#summary");
const table = document.querySelector("#table-wrapper");
const body = document.querySelector("#cards");
const pagination = document.querySelector("#pagination");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const pageNumber = document.querySelector("#page-number");
const dialog = document.querySelector("#preview");
const pageSize = isTextEdition ? 12 : 24;
const fold = value => value.normalize("NFKC").toLowerCase();
const plainText = parts => parts.map(part => part.text).join("");

let records = [];
let page = 0;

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

function renderArt(cell, images, name, label) {
  if (!images?.length) return;
  const art = document.createElement("div");
  art.className = "art-grid";
  images.forEach((coords, index) => {
    const title = name + label + (images.length > 1 ? " " + (index + 1) : "");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "art-button";
    button.setAttribute("aria-label", "放大" + title);
    button.append(artFrame(coords, title));
    button.addEventListener("click", () => {
      document.querySelector("#preview-title").textContent = title;
      document.querySelector("#preview-image").replaceChildren(artFrame(coords, title, true));
      dialog.showModal();
    });
    art.append(button);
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
    renderArt(mainCell, record.images, record.name, "卡图");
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
  renderArt(note, record.noteImages, record.name, "备注图");
  if (isTextEdition) {
    // Preserve table semantics when narrow layouts display rows as grids.
    row.setAttribute("role", "row");
    for (const cell of row.cells) {
      cell.setAttribute("role", cell === name ? "rowheader" : "cell");
    }
  }
  return row;
}

function render() {
  const query = fold(search.value.trim());
  const selected = records.filter(record => (!faction.value || faction.value === record.faction) &&
    (!status.value || status.value === record.status) && record.search.includes(query));
  const pageCount = Math.ceil(selected.length / pageSize);
  page = Math.min(page, Math.max(0, pageCount - 1));
  body.replaceChildren(...selected.slice(page * pageSize, (page + 1) * pageSize).map(renderRow));
  table.hidden = selected.length === 0;
  pagination.hidden = pageCount < 2;
  summary.textContent = selected.length ? "共 " + selected.length + " 条记录" : "没有符合条件的记录";
  pageNumber.textContent = (page + 1) + " / " + pageCount;
  previous.disabled = page === 0;
  next.disabled = page + 1 >= pageCount;
}

function reset() {
  page = 0;
  render();
}

search.addEventListener("input", reset);
faction.addEventListener("change", reset);
status.addEventListener("change", reset);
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

fetch(source, {cache: "no-cache"}).then(response => {
  if (!response.ok) throw new Error("Unable to load roster");
  return response.json();
}).then(data => {
  records = data.map(record => ({...record, search: fold([
    record.code, record.name, record.faction, plainText(record.skills ?? []), plainText(record.note),
  ].join(" "))}));
  for (const name of new Set(records.map(record => record.faction))) faction.add(new Option(name, name));
  for (const name of new Set(records.map(record => record.status))) status.add(new Option(name, name));
  render();
}).catch(() => { summary.textContent = edition + "加载失败，请刷新页面重试。"; });
