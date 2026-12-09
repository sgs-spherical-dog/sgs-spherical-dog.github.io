import {artFrame, renderRichText} from "../../assets/roster-display.mjs";
import {readSkills} from "../bolan/skill-pool.mjs?v=3";
import {decodeShareCode, encodeShareCode} from "./share-code.mjs?v=2";

const numbers = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
const playerCount = document.querySelector("#player-count");
const mySeat = document.querySelector("#my-seat");
const seats = document.querySelector("#seats");
const status = document.querySelector("#roster-status");
const picker = document.querySelector("#picker");
const search = document.querySelector("#general-search");
const results = document.querySelector("#search-results");
const confirm = document.querySelector("#confirm-general");
const markHidden = document.querySelector("#mark-hidden");
const detail = document.querySelector("#general-detail");
const changeGeneral = document.querySelector("#change-general");
const toggleDead = document.querySelector("#toggle-dead");
const exportButton = document.querySelector("#open-export");
const importButton = document.querySelector("#open-import");
const exportDialog = document.querySelector("#export-dialog");
const importDialog = document.querySelector("#import-dialog");
const exportCode = document.querySelector("#export-code");
const importCode = document.querySelector("#import-code");
const copyFeedback = document.querySelector("#copy-feedback");
const importError = document.querySelector("#import-error");
const shareStatus = document.querySelector("#share-status");

const hiddenGeneral = {name: "隐匿者"};
const revealAction = "登记已亮出的武将";
const lineup = numbers.map(() => ({general: null, dead: false}));
const generalKey = ({code, name}) => JSON.stringify([code, name]);
const fold = value => value.normalize("NFKC").toLowerCase();
let roster = null;
let targetSeat = 0;
let detailIndex = 0;
let candidate = null;
let idsByGeneral;
let generalsById;

function portrait(general, eager = false) {
  if (general === hiddenGeneral) {
    const frame = document.createElement("span");
    frame.className = "art-frame hidden-portrait";
    const image = document.createElement("img");
    image.src = new URL("hidden-general.webp", import.meta.url);
    image.alt = "隐匿者武将卡图";
    frame.append(image);
    return frame;
  }
  if (general.art) return artFrame(general.art, `${general.name}武将卡图`, eager);
  const placeholder = document.createElement("span");
  placeholder.className = "art-frame portrait-placeholder";
  placeholder.textContent = "暂无卡图";
  return placeholder;
}

function seatLabel(index) {
  return `${numbers[index]}号位${index === Number(mySeat.value) ? "（我）" : ""}`;
}

function seatItem(index, count, own) {
  const player = lineup[index];
  const element = document.createElement("li");
  element.className = "seat";
  element.dataset.seat = String(index + 1);
  element.toggleAttribute("data-own", index === own);
  element.toggleAttribute("data-dead", player.dead);
  // Seat indices increase counterclockwise from the player's position at the bottom.
  const angle = (index - own) * 2 * Math.PI / count;
  element.style.setProperty("--x", (50 + 41 * Math.sin(angle)) + "%");
  element.style.setProperty("--y", (50 + 41 * Math.cos(angle)) + "%");

  const button = document.createElement("button");
  button.type = "button";
  if (player.general) {
    button.className = "seat-card";
    const action = player.general === hiddenGeneral ? "查看隐匿座位" : "查看技能";
    button.setAttribute("aria-label", `${seatLabel(index)} ${player.general.name}${player.dead ? "，死亡" : ""}，${action}`);
    const name = document.createElement("span");
    name.className = "seat-name";
    name.textContent = player.general.name;
    name.title = player.general.name;
    const image = document.createElement("span");
    image.className = "seat-portrait";
    image.append(portrait(player.general));
    if (player.dead) {
      const badge = document.createElement("span");
      badge.className = "dead-label";
      badge.textContent = "死亡";
      image.append(badge);
    }
    button.append(name, image);
    button.addEventListener("click", () => openDetail(index));
  } else {
    button.className = "choose-general";
    button.textContent = "选择武将";
    button.setAttribute("aria-label", `${seatLabel(index)} 选择武将`);
    button.disabled = !roster;
    button.addEventListener("click", () => openPicker(index));
  }

  const number = document.createElement("span");
  number.className = "seat-number";
  number.textContent = numbers[index];
  if (index === own) {
    const marker = document.createElement("span");
    marker.className = "self";
    marker.textContent = "我";
    number.append(marker);
  }
  element.append(button, number);
  return element;
}

function renderSeats() {
  const count = Number(playerCount.value);
  const own = Number(mySeat.value);
  seats.replaceChildren(...Array.from({length: count}, (_, index) => seatItem(index, count, own)));
}

function updateSeatOptions() {
  const count = Number(playerCount.value);
  const own = Number(mySeat.value);
  mySeat.replaceChildren(...numbers.slice(0, count).map((label, index) => new Option(`${label}号位`, index)));
  mySeat.value = String(own < count ? own : 0);
  renderSeats();
}

function updateCandidate() {
  confirm.disabled = !candidate;
  document.querySelector("#pending-name").textContent = candidate ? `已选 ${candidate.name}` : "";
}

function resultItem(general) {
  const row = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-pressed", String(candidate === general));
  const name = document.createElement("span");
  name.textContent = general.name;
  const meta = document.createElement("span");
  meta.className = "general-meta";
  meta.textContent = [general.code, general.faction].join(" · ");
  button.append(name, meta);
  const skills = document.createElement("span");
  skills.className = "general-skill-names";
  skills.textContent = general.skillNames.join("、");
  button.append(skills);
  button.addEventListener("click", () => {
    results.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    candidate = general;
    button.setAttribute("aria-pressed", "true");
    updateCandidate();
  });
  row.append(button);
  return row;
}

function renderResults() {
  const tokens = fold(search.value.trim()).split(/\s+/u).filter(Boolean);
  const matches = roster.filter(general => tokens.every(token => general.search.includes(token)));
  if (!matches.includes(candidate)) candidate = null;
  results.replaceChildren(...matches.map(resultItem));
  results.scrollTop = 0;
  document.querySelector("#result-count").textContent = matches.length ? `共 ${matches.length} 条记录` : "没有符合条件的武将";
  updateCandidate();
}

function openPicker(index) {
  targetSeat = index;
  candidate = null;
  search.value = "";
  const general = lineup[index].general;
  const hidden = general === hiddenGeneral;
  const action = hidden ? revealAction : general ? "更改武将" : "选择武将";
  markHidden.hidden = hidden;
  document.querySelector("#picker-title").textContent = `${seatLabel(index)} ${action}`;
  renderResults();
  picker.showModal();
  search.focus();
}

function recordGeneral(general) {
  lineup[targetSeat].general = general;
  picker.close();
  renderSeats();
}

function renderDetailStatus() {
  const dead = lineup[detailIndex].dead;
  document.querySelector("#detail-seat").textContent = `${seatLabel(detailIndex)}${dead ? " · 死亡" : ""}`;
  toggleDead.textContent = dead ? "撤销死亡标记" : "标记为死亡";
}

function openDetail(index) {
  detailIndex = index;
  const general = lineup[index].general;
  const hidden = general === hiddenGeneral;
  detail.toggleAttribute("data-hidden-general", hidden);
  document.querySelector("#general-title").textContent = general.name;
  document.querySelector("#general-image").replaceChildren(portrait(general, true));
  changeGeneral.textContent = hidden ? revealAction : "更改武将";
  changeGeneral.classList.toggle("primary", hidden);
  document.querySelector(".detail-copy").hidden = hidden;
  document.querySelector("#hidden-hint").hidden = !hidden;
  const skill = document.querySelector("#general-skills");
  skill.replaceChildren();
  const notes = document.querySelector("#general-notes");
  notes.replaceChildren();
  if (!hidden) {
    renderRichText(skill, general.skills);
    renderRichText(notes, general.note);
    document.querySelector("#notes-section").hidden = !general.note.length;
  }
  renderDetailStatus();
  detail.showModal();
}

function focusSeat(index) {
  seats.querySelector(`[data-seat="${index + 1}"] button`)?.focus({preventScroll: true});
}

function prepareShareIds(entries) {
  idsByGeneral = new Map(entries.map((pair, index) => [JSON.stringify(pair), index + 1]));
  const generalsByKey = new Map(roster.map(general => [generalKey(general), general]));
  generalsById = new Map(entries.map((pair, index) => [index + 1, generalsByKey.get(JSON.stringify(pair))]));
  exportButton.disabled = false;
  importButton.disabled = false;
}

function exportLineup() {
  const ids = lineup.slice(0, Number(playerCount.value)).map(({general}) => {
    if (general === hiddenGeneral) return null;
    return general ? idsByGeneral.get(generalKey(general)) : 0;
  });
  if (ids.includes(undefined)) {
    shareStatus.textContent = "有武将尚未分配牌局码编号，暂时无法导出这个牌局。";
    return;
  }
  shareStatus.textContent = "";
  copyFeedback.textContent = "";
  exportCode.value = encodeShareCode(ids);
  exportDialog.showModal();
  exportCode.focus();
  exportCode.select();
}

function importLineup(ids) {
  const missing = [];
  lineup.forEach((player, index) => {
    const id = ids[index];
    player.general = id === null ? hiddenGeneral : generalsById.get(id) ?? null;
    player.dead = false;
    if (id && !player.general) missing.push(numbers[index]);
  });
  playerCount.value = String(ids.length);
  updateSeatOptions();
  const unavailable = missing.length ? `${missing.join("、")}号位的武将当前不可选，已留空。` : "";
  shareStatus.textContent = `已导入 ${ids.length} 人牌局。${unavailable}`;
}

playerCount.addEventListener("change", updateSeatOptions);
mySeat.addEventListener("change", renderSeats);
search.addEventListener("input", renderResults);
document.querySelector("#cancel-picker").addEventListener("click", () => picker.close());
markHidden.addEventListener("click", () => recordGeneral(hiddenGeneral));
document.querySelector("#picker-form").addEventListener("submit", event => {
  event.preventDefault();
  if (candidate) recordGeneral(candidate);
});
picker.addEventListener("close", () => focusSeat(targetSeat));
detail.addEventListener("close", () => {
  if (!picker.open) focusSeat(detailIndex);
});
changeGeneral.addEventListener("click", () => {
  detail.close();
  openPicker(detailIndex);
});
toggleDead.addEventListener("click", () => {
  lineup[detailIndex].dead = !lineup[detailIndex].dead;
  renderSeats();
  renderDetailStatus();
});

exportButton.addEventListener("click", exportLineup);
document.querySelector("#copy-code").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(exportCode.value);
    copyFeedback.textContent = "已复制牌局码。";
  } catch {
    exportCode.focus();
    exportCode.select();
    copyFeedback.textContent = "已选中牌局码，可以手动复制。";
  }
});
importButton.addEventListener("click", () => {
  importCode.value = "";
  importError.textContent = "";
  importDialog.showModal();
  importCode.focus();
});
document.querySelector("#cancel-import").addEventListener("click", () => importDialog.close());
document.querySelector("#import-form").addEventListener("submit", event => {
  event.preventDefault();
  let ids;
  try {
    ids = decodeShareCode(importCode.value);
  } catch {
    importError.textContent = "牌局码有误，请检查是否完整并保留大小写。";
    return;
  }
  importLineup(ids);
  importDialog.close();
});

for (let n = 2; n <= numbers.length; n++) playerCount.add(new Option(String(n), n));
playerCount.value = "8";
updateSeatOptions();

async function loadRoster(path) {
  const response = await fetch(new URL(path, import.meta.url), {cache: "no-cache"});
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response.json();
}

const shareIds = loadRoster("share-ids.json").catch(() => null);
try {
  const [textRoster, cardRoster] = await Promise.all([
    loadRoster("../../text/roster.json"),
    loadRoster("../../cards/cards.json"),
  ]);
  const images = new Map(cardRoster.map(general => [generalKey(general), general.images[0]]));
  roster = textRoster.filter(general => general.status !== "不在将池").map(general => ({
    ...general,
    art: images.get(generalKey(general)),
    search: fold(`${general.name} ${general.code} ${general.faction}`),
    skillNames: readSkills(general.skills).map(skill => skill.name),
  }));
  status.hidden = true;
  renderSeats();
  const entries = await shareIds;
  if (Array.isArray(entries) && entries.length) prepareShareIds(entries);
  else shareStatus.textContent = "牌局码数据加载失败。";
} catch {
  status.textContent = "将池加载失败，请刷新页面重试。";
}
