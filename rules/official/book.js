const toggle = document.querySelector('#toggle');
const links = document.querySelector('#links');
const entries = [...links.querySelectorAll('a')];
function menu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? '目录收起' : '目录展开';
  if (open) highlight();
}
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
  for (let d = link.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
  menu(false);
});
function highlight() {
  links.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const a = entries.find(a => a.hash === location.hash);
  if (!a) return;
  for (let d = a.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  a.setAttribute('aria-current','location');
  links.scrollTop += a.getBoundingClientRect().top - links.getBoundingClientRect().top - links.clientHeight / 3;
}
window.addEventListener('hashchange', highlight);
highlight();
