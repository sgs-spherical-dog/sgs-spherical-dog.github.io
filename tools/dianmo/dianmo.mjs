import {skillCard} from "../../assets/skill-card.mjs";

const draw = document.querySelector("#draw");
const poolStatus = document.querySelector("#pool-status");
const library = document.querySelector("#library");
const candidates = document.querySelector("#candidates");
const options = document.querySelector("#options");
const slots = document.querySelector("#slots");
const slotsTitle = document.querySelector("#slots-title");
const slotCount = document.querySelector("#slot-count");
const slotStatus = document.querySelector("#slot-status");

const owned = Array(4).fill(null);
let pending = null;

function action(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function emptySlot() {
  const card = document.createElement("article");
  card.className = "skill empty-slot";
  const label = document.createElement("p");
  label.textContent = "空栏";
  card.append(label);
  return card;
}

function commitSkill(index) {
  if (!pending) return;
  const previous = owned[index];
  owned[index] = pending;
  pending = null;
  candidates.hidden = true;
  slotStatus.textContent = previous
    ? `已用「${owned[index].name}」替换「${previous.name}」。`
    : `已获得「${owned[index].name}」。`;
  renderSlots();
  slotsTitle.focus();
}

function renderSlots() {
  slots.replaceChildren(...owned.map((skill, index) => {
    const card = skill ? skillCard(skill) : emptySlot();
    if (pending) {
      card.append(action(skill ? `替换「${skill.name}」` : `放入第 ${index + 1} 栏`, () => commitSkill(index)));
    }
    return card;
  }));
  slotCount.textContent = `${owned.filter(Boolean).length}/${owned.length}`;
}

function choose(skill, button) {
  pending = skill;
  options.querySelectorAll("button[aria-pressed]").forEach(option => option.setAttribute("aria-pressed", String(option === button)));
  const instruction = owned.every(Boolean) ? "四栏已满，请选择要替换的技能。" : "请选择空栏或要替换的技能。";
  slotStatus.textContent = `已选「${skill.name}」。${instruction}`;
  renderSlots();
  slotsTitle.scrollIntoView({block: "start"});
  slotsTitle.focus({preventScroll: true});
}

function candidate(skill) {
  const card = skillCard(skill);
  const button = action(`选用「${skill.name}」`, () => choose(skill, button));
  button.setAttribute("aria-pressed", "false");
  card.append(button);
  return card;
}

function drawCandidates(pool) {
  const available = pool.filter(skill => !owned.includes(skill));
  const first = available.splice(Math.floor(Math.random() * available.length), 1)[0];
  const second = available[Math.floor(Math.random() * available.length)];
  library.open = false;
  pending = null;
  slotStatus.textContent = "";
  renderSlots();
  options.replaceChildren(candidate(first), candidate(second));
  candidates.hidden = false;
  document.querySelector("#pick-title").focus();
}

renderSlots();
try {
  const response = await fetch("skills.json", {cache: "no-cache"});
  if (!response.ok) throw new Error("Unable to load Dianmo skills");
  const pool = await response.json();
  document.querySelector("#library-skills").replaceChildren(...pool.map(skill => skillCard(skill, "h2")));
  library.hidden = false;
  poolStatus.textContent = `技能池共 ${pool.length} 项`;
  draw.disabled = false;
  draw.addEventListener("click", () => drawCandidates(pool));
} catch {
  poolStatus.textContent = "技能池加载失败，请刷新页面重试。";
}
