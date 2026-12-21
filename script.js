document.documentElement.classList.add('js');
document.getElementById('year').textContent = new Date().getFullYear();

/* Mobile menu */
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
}
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuBtn.focus();
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.site-header')) setMenu(false);
});

/* Gallery filter */
const items = [...document.querySelectorAll('#gallery li')];
const filterBtns = [...document.querySelectorAll('.filters button')];
const filterStatus = document.getElementById('filter-status');

filterBtns.forEach((btn) => btn.addEventListener('click', () => {
  const wanted = btn.dataset.filter;
  filterBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn));
  items.forEach((li) => {
    li.hidden = wanted !== 'all' && !li.dataset.cat.split(' ').includes(wanted);
  });
  const count = items.filter((li) => !li.hidden).length;
  filterStatus.textContent = `Showing ${count} photos: ${btn.textContent}`;
}));

/* Photo viewer: steps through whichever photos the filter is showing */
const lightbox = document.getElementById('lightbox');
const lbImg = document.getElementById('lb-img');
const lbCap = document.getElementById('lb-cap');
let current = null;

function show(li) {
  const img = li.querySelector('img');
  current = li;
  lbImg.src = img.src;
  lbImg.alt = img.alt;
  lbCap.textContent = li.querySelector('span').textContent;
}
function step(by) {
  const visible = items.filter((li) => !li.hidden);
  show(visible[(visible.indexOf(current) + by + visible.length) % visible.length]);
}

items.forEach((li) => li.querySelector('button').addEventListener('click', () => {
  show(li);
  lightbox.showModal();
}));
lightbox.querySelector('.lb-close').addEventListener('click', () => lightbox.close());
lightbox.querySelector('.lb-prev').addEventListener('click', () => step(-1));
lightbox.querySelector('.lb-next').addEventListener('click', () => step(1));
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox || e.target.tagName === 'FIGURE') lightbox.close();
});
lightbox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
