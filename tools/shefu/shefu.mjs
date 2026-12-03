const replaceOnRemoval = document.querySelector("main").dataset.recordMode === "xianlue";
const excludedForXianlue = new Set(["【杀】", "【闪】", "【桃】", "【酒】", "【乐不思蜀】", "【兵粮寸断】", "【闪电】"]);
const record = document.querySelector("#record");
const manage = document.querySelector("#manage");
const hide = document.querySelector("#hide");
const count = document.querySelector("#record-count strong");
const feedback = document.querySelector("#feedback");
const panel = document.querySelector("#private-panel");
const privateTitle = document.querySelector("#private-title");
const choices = document.querySelector("#choices");
const reveal = document.querySelector("#reveal");
const revealedName = document.querySelector("#revealed-name");

const recorded = new Set();
let cards = [];
let activeControl = null;
let pendingName = null;

function atLimit() {
  return recorded.size >= (replaceOnRemoval ? Math.min(1, cards.length) : cards.length);
}

function updateCount() {
  count.textContent = String(recorded.size);
  record.disabled = atLimit();
  manage.disabled = recorded.size === 0;
}

function conceal() {
  panel.hidden = true;
  choices.replaceChildren();
  activeControl?.setAttribute("aria-expanded", "false");
  activeControl = null;
}

function focusControl(preferred) {
  (preferred.disabled ? (preferred === record ? manage : record) : preferred).focus();
}

function addRecord(name) {
  if (recorded.has(name) || atLimit()) return;
  recorded.add(name);
  conceal();
  updateCount();
  feedback.textContent = replaceOnRemoval ? "已记录牌名。" : "已记录一张伏兵。";
  focusControl(record);
}

function revealRecord(name) {
  if (!recorded.has(name)) return;
  conceal();
  pendingName = name;
  revealedName.textContent = name;
  reveal.returnValue = "";
  reveal.showModal();
}

function showChoices(control, title, names, select) {
  if (activeControl === control) {
    conceal();
    return;
  }
  conceal();
  activeControl = control;
  feedback.textContent = "";
  privateTitle.textContent = title;
  choices.replaceChildren(...names.map(name => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.addEventListener("click", () => select(name));
    return button;
  }));
  activeControl.setAttribute("aria-expanded", "true");
  panel.hidden = false;
  privateTitle.focus();
}

function showRecordChoices(title) {
  showChoices(record, title, cards.filter(name => !recorded.has(name)), addRecord);
}

record.addEventListener("click", () => showRecordChoices("选择一个未记录的牌名"));
manage.addEventListener("click", () => {
  if (replaceOnRemoval && recorded.size === 1) {
    revealRecord(recorded.values().next().value);
    return;
  }
  showChoices(manage, "选择要展示并移去的记录", [...recorded], revealRecord);
});
hide.addEventListener("click", () => {
  const control = activeControl;
  conceal();
  focusControl(control);
});
reveal.addEventListener("close", () => {
  const removed = reveal.returnValue === "remove" && recorded.delete(pendingName);
  pendingName = null;
  revealedName.textContent = "";
  updateCount();
  if (removed && replaceOnRemoval) {
    showRecordChoices("选择下一个要记录的牌名");
    return;
  }
  feedback.textContent = removed ? "已移去一张伏兵。" : "已取消移去。";
  focusControl(manage);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) conceal();
});

try {
  const response = await fetch(new URL("card-names.json", import.meta.url), {cache: "no-cache"});
  if (!response.ok) throw new Error("Unable to load card names");
  const names = await response.json();
  cards = replaceOnRemoval ? names.filter(name => !excludedForXianlue.has(name)) : names;
  updateCount();
  feedback.textContent = "";
} catch {
  feedback.textContent = "牌名载入失败，请刷新页面重试。";
}
