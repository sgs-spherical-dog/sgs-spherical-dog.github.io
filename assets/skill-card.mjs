export function skillCard(skill, heading = "h3") {
  const card = document.createElement("article");
  card.className = "skill";
  const name = document.createElement(heading);
  name.textContent = skill.name;
  card.append(name);
  if (skill.sources?.length) {
    const source = document.createElement("p");
    source.className = "skill-source";
    source.textContent = skill.sources.join("、");
    card.append(source);
  }
  const description = document.createElement("p");
  description.className = "skill-description";
  description.textContent = skill.description;
  card.append(description);
  return card;
}
