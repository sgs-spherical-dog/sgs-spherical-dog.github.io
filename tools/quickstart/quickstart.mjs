import {artFrame, renderRichText} from "../../assets/roster-display.mjs";
import {readSkills} from "../bolan/skill-pool.mjs?v=3";

const numbers = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
const playerCount = document.querySelector("#player-count");
const mySeat = document.querySelector("#my-seat");
const seats = document.querySelector("#seats");
const status = document.querySelector("#roster-status");
const picker = document.querySelector("#picker");
const search = document.querySelector("#general-search");
const results = document.querySelector("#search-results");
const confirm = document.querySelector("#confirm-general");
const detail = document.querySelector("#general-detail");
const toggleDead = document.querySelector("#toggle-dead");

const lineup = numbers.map(() => ({general: null, dead: false}));
const generalKey = ({code, name}) => JSON.stringify([code, name]);
const fold = value => value.normalize("NFKC").toLowerCase();
let roster = null;
let targetSeat = 0;
let detailIndex = 0;
let candidate = null;

function portrait(general, eager = false) {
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
    button.setAttribute("aria-label", `${seatLabel(index)} ${player.general.name}${player.dead ? "，死亡" : ""}，查看技能`);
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
  const action = lineup[index].general ? "更改武将" : "选择武将";
  document.querySelector("#picker-title").textContent = `${seatLabel(index)} ${action}`;
  renderResults();
  picker.showModal();
  search.focus();
}

function renderDetailStatus() {
  const dead = lineup[detailIndex].dead;
  document.querySelector("#detail-seat").textContent = `${seatLabel(detailIndex)}${dead ? " · 死亡" : ""}`;
  toggleDead.textContent = dead ? "撤销死亡标记" : "标记为死亡";
}

function openDetail(index) {
  detailIndex = index;
  const general = lineup[index].general;
  document.querySelector("#general-title").textContent = general.name;
  document.querySelector("#general-image").replaceChildren(portrait(general, true));
  const skill = document.querySelector("#general-skills");
  skill.replaceChildren();
  renderRichText(skill, general.skills);
  const notes = document.querySelector("#general-notes");
  notes.replaceChildren();
  renderRichText(notes, general.note);
  document.querySelector("#notes-section").hidden = !general.note.length;
  renderDetailStatus();
  detail.showModal();
}

function focusSeat(index) {
  seats.querySelector(`[data-seat="${index + 1}"] button`)?.focus({preventScroll: true});
}

playerCount.addEventListener("change", updateSeatOptions);
mySeat.addEventListener("change", renderSeats);
search.addEventListener("input", renderResults);
document.querySelector("#cancel-picker").addEventListener("click", () => picker.close());
document.querySelector("#picker-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!candidate) return;
  lineup[targetSeat].general = candidate;
  picker.close();
  renderSeats();
});
picker.addEventListener("close", () => focusSeat(targetSeat));
detail.addEventListener("close", () => {
  if (!picker.open) focusSeat(detailIndex);
});
document.querySelector("#change-general").addEventListener("click", () => {
  detail.close();
  openPicker(detailIndex);
});
toggleDead.addEventListener("click", () => {
  lineup[detailIndex].dead = !lineup[detailIndex].dead;
  renderSeats();
  renderDetailStatus();
});

for (let n = 2; n <= numbers.length; n++) playerCount.add(new Option(String(n), n));
playerCount.value = "8";
updateSeatOptions();

async function loadRoster(path) {
  const response = await fetch(new URL(path, import.meta.url), {cache: "no-cache"});
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response.json();
}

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
} catch {
  status.textContent = "将池加载失败，请刷新页面重试。";
}
