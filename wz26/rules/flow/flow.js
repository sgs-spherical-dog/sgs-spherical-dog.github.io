const modal = document.querySelector('dialog');
const viewer = modal.querySelector('.viewer');
const picture = viewer.querySelector('img');
const controls = modal.querySelector('form');
let scale;

function resize(value) {
  scale = Math.max(50, Math.min(300, value));
  picture.style.width = Math.round(picture.naturalWidth * scale / 100) + 'px';
  controls.querySelector('output').textContent = scale + '%';
}

for (const link of document.querySelectorAll('figure a')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    picture.alt = link.querySelector('img').alt;
    picture.onload = () => {
      resize(window.innerWidth < 720 ? 110 : 150);
      modal.showModal();
      viewer.scrollTo(0, 0);
    };
    picture.src = link.href;
  });
}

for (const button of controls.querySelectorAll('[data-step]')) {
  button.onclick = () => resize(scale + Number(button.dataset.step));
}
