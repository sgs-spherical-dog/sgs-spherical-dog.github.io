const excluded = "a, button, label, summary, input, select, textarea, script, style, pre, code, svg, [contenteditable], [data-glossary-ignore]";
const inlineText = ":is(span, strong, em, b, i, u, s, small, mark, sub, sup, abbr):not([id], [role])";

function wrapTerms(nodes, pattern) {
  let text = "";
  const segments = nodes.map(node => {
    const start = text.length;
    text += node.data;
    return {node, start, end: text.length};
  });

  const currentTerm = nodes[0].parentElement.closest(".glossary-definition")?.dataset.currentTerm;
  const matches = [...text.matchAll(pattern)].filter(match => match[0] !== currentTerm);
  // Work backwards so each match retains its original text offsets.
  for (const match of matches.reverse()) {
    const finish = match.index + match[0].length;
    const start = segments.find(segment => match.index < segment.end);
    const end = segments.find(segment => finish <= segment.end);
    const range = document.createRange();
    range.setStart(start.node, match.index - start.start);
    range.setEnd(end.node, finish - end.start);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "glossary-term";
    trigger.dataset.glossaryTerm = match[0];
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.append(range.extractContents());
    range.insertNode(trigger);
  }
  return matches.length > 0;
}

function decorate(root, pattern) {
  const runs = [];
  let run = [];
  function breakRun() {
    if (run.length) runs.push(run);
    run = [];
  }
  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE && node.data.length) run.push(node);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches(excluded)) {
      breakRun();
      return;
    }
    const inline = node.matches(inlineText);
    if (!inline) breakRun();
    for (const child of node.childNodes) visit(child);
    if (!inline) breakRun();
  }
  visit(root);
  breakRun();

  let changed = false;
  for (const nodes of runs) {
    if (wrapTerms(nodes, pattern)) changed = true;
  }
  return changed;
}

function changedRoot(node) {
  let root = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  while (root?.matches(inlineText)) root = root.parentElement;
  return root?.isConnected && !root.closest(excluded) ? root : null;
}

function watchTerms(pattern) {
  const options = {subtree: true, childList: true, characterData: true};
  function decorateRoots(roots) {
    let changed = false;
    for (const root of roots) {
      if (decorate(root, pattern)) changed = true;
    }
    if (changed) document.dispatchEvent(new Event("sgs:glossary-updated"));
  }

  const observer = new MutationObserver(records => {
    const roots = [...new Set(records.map(record => changedRoot(record.target)).filter(Boolean))];
    observer.disconnect();
    try {
      decorateRoots(roots.filter(root => !roots.some(other => other !== root && other.contains(root))));
    } finally {
      observer.observe(document.body, options);
    }
  });
  decorateRoots([document.body]);
  observer.observe(document.body, options);
}

function setupDialog(entries) {
  const dialog = document.createElement("dialog");
  dialog.className = "glossary-dialog";
  dialog.setAttribute("aria-labelledby", "glossary-title");
  dialog.innerHTML = `
    <div class="glossary-panel">
      <header class="glossary-heading">
        <div data-glossary-ignore>
          <p class="glossary-category"></p>
          <h2 id="glossary-title"></h2>
        </div>
        <form method="dialog"><button type="submit" autofocus>关闭</button></form>
      </header>
      <div class="glossary-definition"></div>
    </div>`;
  document.body.append(dialog);
  const category = dialog.querySelector(".glossary-category");
  const title = dialog.querySelector("#glossary-title");
  const definition = dialog.querySelector(".glossary-definition");
  const close = dialog.querySelector("button");
  let opener = null;

  document.body.addEventListener("click", event => {
    const trigger = event.target.closest("[data-glossary-term]");
    const term = trigger?.dataset.glossaryTerm;
    const entry = entries.get(term);
    if (!entry) return;
    category.textContent = entry.category;
    title.textContent = term;
    definition.dataset.currentTerm = term;
    const description = entry.description || "具体解释待补充。";
    const parts = description.split(/\*\*([^*\n]+)\*\*/u).map((text, index) => {
      if (index % 2 === 0) return document.createTextNode(text);
      const emphasis = document.createElement("strong");
      emphasis.textContent = text;
      return emphasis;
    });
    definition.replaceChildren(...parts);
    if (dialog.open) {
      dialog.scrollTop = 0;
      close.focus({preventScroll: true});
    } else {
      opener = trigger;
      dialog.showModal();
    }
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    opener?.focus({preventScroll: true});
    opener = null;
  });
}

try {
  const response = await fetch(new URL("glossary.json", import.meta.url), {cache: "no-cache"});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const groups = await response.json();
  const entries = new Map(Object.entries(groups).flatMap(([category, terms]) =>
    Object.entries(terms).map(([term, description]) => [term, {category, description}])));
  const words = [...entries.keys()].sort((first, second) => second.length - first.length)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length) {
    setupDialog(entries);
    watchTerms(new RegExp(words.join("|"), "gu"));
  }
} catch (error) {
  console.error("术语表加载失败", error);
}
