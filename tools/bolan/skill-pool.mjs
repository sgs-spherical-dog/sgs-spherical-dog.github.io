export function readSkills(parts) {
  const lines = [[]];
  for (const part of parts) {
    part.text.split(/\r\n|\r|\n/).forEach((text, index) => {
      if (index) lines.push([]);
      if (text) lines.at(-1).push({text, bold: part.bold});
    });
  }

  const skills = [];
  for (const line of lines) {
    const text = line.map(part => part.text).join("");
    const heading = text.match(/^([^\s]+)[\u3000\t]+/u);
    // A line can continue the previous description even if it has full-width spaces.
    let boldPrefix = "";
    for (const part of line) {
      if (!part.bold) break;
      boldPrefix += part.text;
    }
    if (heading && boldPrefix.startsWith(heading[1])) {
      skills.push({name: heading[1], description: text.slice(heading[0].length)});
    } else if (skills.length) {
      skills.at(-1).description += "\n" + text;
    }
  }
  return skills;
}

export function collectSkills(roster) {
  const pool = new Map();
  for (const character of roster) {
    if (character.status === "不在将池") continue;
    for (const {name, description} of readSkills(character.skills)) {
      const text = description.trim();
      if (name === "博览" || !text.startsWith("出牌阶段限一次")) continue;
      const key = JSON.stringify([name, text]);
      if (!pool.has(key)) pool.set(key, {name, description: text, sources: []});
      const {sources} = pool.get(key);
      if (!sources.includes(character.name)) sources.push(character.name);
    }
  }
  return [...pool.values()];
}

export function drawSkills(pool, random = Math.random) {
  let available = pool;
  const drawn = [];
  while (drawn.length < 3 && available.length) {
    const chosen = available[Math.floor(random() * available.length)];
    drawn.push(chosen);
    available = available.filter(skill => skill.name !== chosen.name);
  }
  return drawn;
}
