const toggle = document.querySelector('#toggle');
const search = document.querySelector('input');
const links = document.querySelector('#links');
const entries = [...links.querySelectorAll('a')];
const groups = [...links.querySelectorAll('details')].reverse();
function menu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  if (open) search.focus({preventScroll:true});
}
search.disabled = false;
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') menu(false);
});
document.addEventListener('click', e => {
  if (!e.target.closest('aside')) menu(false);
});
document.querySelector('#directory').addEventListener('click', e => {
  const link = e.target.closest('a');
  if (!link) return;
  if (search.value) { search.value = ""; search.oninput(); }
  for (let d = link.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
  menu(false);
});
search.oninput = () => {
  const q = search.value.trim().toLowerCase();
  for (const a of entries) a.hidden = !a.textContent.toLowerCase().includes(q);
  for (const d of groups) {
    const title = d.querySelector('summary a');
    const child = d.querySelector(':scope > a:not([hidden]), :scope > details:not([hidden])');
    d.hidden = title.hidden && !child;
    title.hidden = false;
    d.open = Boolean(q && child);
  }
  document.querySelector('aside small').hidden = !!links.querySelector(':scope > :not([hidden])');
  links.scrollTop = 0;
};
search.onkeydown = e => {
  if (e.key === 'Enter') entries.find(a => a.textContent.toLowerCase().includes(search.value.trim().toLowerCase()))?.click();
};
function highlight() {
  links.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const a = entries.find(a => a.hash === location.hash);
  if (!a) return;
  if (a.closest('[hidden]')) { search.value = ''; search.oninput(); }
  for (let d = a.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  a.setAttribute('aria-current','location');
  links.scrollTop += a.getBoundingClientRect().top - links.getBoundingClientRect().top - links.clientHeight / 3;
}
window.addEventListener('hashchange', highlight);
highlight();
