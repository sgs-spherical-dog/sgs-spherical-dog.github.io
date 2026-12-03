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

function updateCount() {
  count.textContent = String(recorded.size);
  record.disabled = recorded.size === cards.length;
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
  if (recorded.has(name)) return;
  recorded.add(name);
  conceal();
  updateCount();
  feedback.textContent = "已记录一张伏兵。";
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

record.addEventListener("click", () => {
  showChoices(record, "选择一个未记录的牌名", cards.filter(name => !recorded.has(name)), addRecord);
});
manage.addEventListener("click", () => {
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
  feedback.textContent = removed ? "已移去一张伏兵。" : "已取消移去。";
  focusControl(manage);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) conceal();
});

try {
  const response = await fetch(new URL("card-names.json", import.meta.url), {cache: "no-cache"});
  if (!response.ok) throw new Error("Unable to load Shefu card names");
  cards = await response.json();
  updateCount();
  feedback.textContent = "";
} catch {
  feedback.textContent = "牌名载入失败，请刷新页面重试。";
}
