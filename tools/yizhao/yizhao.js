"use strict";

const counter = document.querySelector("#huang");
const ranks = document.querySelector("#ranks");
const undo = document.querySelector("#undo");
const reset = document.querySelector("#reset");
const additions = [];
let total = 0;

function render() {
  counter.value = String(total);
  undo.disabled = additions.length === 0;
  reset.disabled = additions.length === 0;
}

ranks.addEventListener("click", event => {
  const rank = event.target.closest("button[data-points]");
  if (!rank) return;
  const points = Number(rank.dataset.points);
  additions.push(points);
  total += points;
  render();
});

undo.addEventListener("click", () => {
  total -= additions.pop() ?? 0;
  render();
});

reset.addEventListener("click", () => {
  additions.length = 0;
  total = 0;
  render();
});
