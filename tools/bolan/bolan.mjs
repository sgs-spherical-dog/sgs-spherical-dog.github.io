import {collectSkills, drawSkills} from "./skill-pool.mjs?v=2";

const draw = document.querySelector("#draw");
const status = document.querySelector("#pool-status");
const library = document.querySelector("#library");
const librarySkills = document.querySelector("#library-skills");
const candidates = document.querySelector("#candidates");
const options = document.querySelector("#options");
const result = document.querySelector("#result");
const selected = document.querySelector("#selected");

function skillCard(skill, heading = "h3") {
  const card = document.createElement("article");
  card.className = "skill";
  const name = document.createElement(heading);
  name.textContent = skill.name;
  const source = document.createElement("p");
  source.className = "skill-source";
  source.textContent = skill.sources.join("、");
  const description = document.createElement("p");
  description.className = "skill-description";
  description.textContent = skill.description;
  card.append(name, source, description);
  return card;
}

function pickSkill(skill) {
  candidates.hidden = true;
  selected.replaceChildren(skillCard(skill));
  result.hidden = false;
  document.querySelector("#result-title").focus();
}

function candidate(skill) {
  const card = skillCard(skill);
  const pick = document.createElement("button");
  pick.type = "button";
  pick.textContent = `选用「${skill.name}」`;
  pick.addEventListener("click", () => pickSkill(skill));
  card.append(pick);
  return card;
}

try {
  const roster = await fetch(new URL("../../text/roster.json", import.meta.url), {cache: "no-cache"});
  if (!roster.ok) throw new Error("Unable to load roster");
  const pool = collectSkills(await roster.json());
  if (pool.length) {
    librarySkills.replaceChildren(...pool.map(skill => skillCard(skill, "h2")));
    library.hidden = false;
  }
  if (new Set(pool.map(skill => skill.name)).size < 3) {
    status.textContent = "技能池至少需要三个不同名称的技能。";
  } else {
    status.textContent = `技能池共 ${pool.length} 项`;
    draw.disabled = false;
    draw.addEventListener("click", () => {
      library.open = false;
      result.hidden = true;
      options.replaceChildren(...drawSkills(pool).map(candidate));
      candidates.hidden = false;
      document.querySelector("#pick-title").focus();
    });
  }
} catch {
  status.textContent = "技能池加载失败，请刷新页面重试。";
}
