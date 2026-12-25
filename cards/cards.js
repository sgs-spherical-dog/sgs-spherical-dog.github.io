"use strict";

const collection = document.querySelector(".cards-page");
const {edition, source} = collection.dataset;
const isTextEdition = collection.classList.contains("text-edition");
const isTournament = edition === "身份将池" || collection.hasAttribute("data-tournament");
const noteLabel = isTournament ? "FAQ" : "备注";
const search = document.querySelector("#search");
const faction = document.querySelector("#faction");
const status = document.querySelector("#status");
const filterMenus = [faction, status].filter(Boolean);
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
const noteResize = isTextEdition ? new ResizeObserver(entries => {
  for (const {target} of entries) updateNoteToggle(target);
}) : null;

if (isTextEdition) {
  const refreshNotes = () => {
    for (const content of body.querySelectorAll(".note-content")) updateNoteToggle(content);
  };
  document.fonts.addEventListener("loadingdone", refreshNotes);
  document.addEventListener("sgs:glossary-updated", refreshNotes);
}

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
    if (part.skillName) span.classList.add("skill-name");
    cell.append(span);
  }
}

function markSkillNames(parts, skillNames) {
  let atLineStart = true;
  return parts.flatMap((part, index) => {
    // Bold text is a heading only when it starts a line and has a heading separator.
    const heading = atLineStart && part.bold && part.text.match(/^((?:(?:10|[A2-9JQK]) )?)(\p{Script=Han}+)/u);
    if (part.text) atLineStart = /[\r\n]$/.test(part.text);
    if (!heading) return part;

    const [title, prefix, name] = heading;
    const rest = part.text.slice(title.length);
    const following = rest || parts[index + 1]?.text || "";
    // A remark can also use an existing skill name as a standalone section title.
    const sectionTitle = skillNames.has(name) && /^（[^）\r\n]+）(?:[\r\n]|$)/u.test(following);
    if (!/^[\u3000\t]/u.test(following) && !sectionTitle) return part;

    skillNames.add(name);
    return [
      ...(prefix ? [{...part, text: prefix}] : []),
      {...part, text: name, skillName: true},
      ...(rest ? [{...part, text: rest}] : []),
    ];
  });
}

function updateNoteToggle(content) {
  const collapsed = content.classList.contains("is-collapsed");
  if (collapsed) {
    content.nextElementSibling.hidden = content.scrollHeight <= content.clientHeight;
  }
  const visibleBottom = collapsed ? content.getBoundingClientRect().bottom : Infinity;
  for (const term of content.querySelectorAll("[data-glossary-term]")) {
    term.tabIndex = term.getBoundingClientRect().bottom > visibleBottom + 1 ? -1 : 0;
  }
}

function renderTextNote(cell, record, index, skillNames) {
  if (!record.note.length) return;

  const content = document.createElement("div");
  content.id = `note-${index}`;
  content.className = "note-content is-collapsed";
  renderRichText(content, markSkillNames(record.note, skillNames));

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "note-toggle";
  toggle.hidden = true;
  toggle.textContent = "展开";
  toggle.setAttribute("aria-label", `展开${record.name}的${noteLabel}`);
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", content.id);
  toggle.addEventListener("click", () => {
    const collapsed = content.classList.toggle("is-collapsed");
    const label = collapsed ? "展开" : "收起";
    toggle.textContent = label;
    toggle.setAttribute("aria-label", `${label}${record.name}的${noteLabel}`);
    toggle.setAttribute("aria-expanded", String(!collapsed));
    if (collapsed) toggle.scrollIntoView({block: "nearest"});
  });
  cell.append(content, toggle);
  noteResize.observe(content);
}

function renderRow(record, index) {
  const row = document.createElement("tr");
  if (!isTournament) {
    const id = row.insertCell();
    id.className = "code";
    id.textContent = record.code;
  }
  const side = row.insertCell();
  side.className = "faction";
  side.textContent = record.faction;
  const name = document.createElement("th");
  name.scope = "row";
  name.textContent = record.name;
  if (isTournament) {
    const traits = document.createElement("small");
    traits.className = "traits";
    traits.textContent = record.gender + " · " + record.hp;
    name.append(traits);
  }
  row.append(name);

  const mainCell = row.insertCell();
  const skillNames = isTextEdition ? new Set() : null;
  if (isTextEdition) {
    mainCell.className = "skills";
    renderRichText(mainCell, markSkillNames(record.skills, skillNames));
  } else {
    mainCell.className = "art-cell";
    renderArt(mainCell, record, record.images, "卡图");
  }

  if (status) {
    const state = document.createElement("span");
    state.className = "state";
    state.textContent = record.status;
    if (record.isLord) {
      row.classList.add("lord-row");
      state.classList.add("lord");
      if (record.lordOnly) {
        const restriction = document.createElement("small");
        restriction.textContent = "仅限主公使用";
        state.append(restriction);
      }
    }
    if (record.color) {
      state.style.setProperty("--state-color", "#" + record.color);
      row.style.setProperty("--row-color", "#" + record.color);
    }
    const stateCell = row.insertCell();
    stateCell.className = "state-cell";
    stateCell.append(state);
  }
  const note = row.insertCell();
  note.className = "note";
  if (isTextEdition) {
    renderTextNote(note, record, index, skillNames);
    // Preserve table semantics when narrow layouts display rows as grids.
    row.setAttribute("role", "row");
    for (const cell of row.cells) {
      cell.setAttribute("role", cell === name ? "rowheader" : "cell");
    }
  } else {
    renderRichText(note, record.note);
    renderArt(note, record, record.noteImages, "备注图");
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
  const statuses = status ? selectedValues(status) : new Set();
  filteredRecords = records.filter(record => (!factions.size || factions.has(record.faction)) &&
    (!statuses.size || statuses.has(record.status)) && record.search.includes(query));
  const pageCount = Math.ceil(filteredRecords.length / pageSize);
  page = Math.min(page, Math.max(0, pageCount - 1));
  noteResize?.disconnect();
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
  if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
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
    if (!dialog.open || !dialog.contains(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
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
  if (isTournament && status) {
    for (const record of data) {
      record.status = record.isLord ? "常备主公" : "其他武将";
    }
  }
  records = data.map(record => ({...record, search: fold([
    record.code, record.name, record.faction, plainText(record.skills ?? []), plainText(record.note),
    ...(record.noteImageLabels ?? []),
    ...(isTournament && status ? [record.status, record.lordOnly ? "仅限主公使用" : ""] : []),
  ].join(" "))}));
  setFilterChoices(faction, new Set(records.map(record => record.faction)));
  if (status) setFilterChoices(status, new Set(records.map(record => record.status)));
  render();
}).catch(() => { summary.textContent = edition + "加载失败，请刷新页面重试。"; });
