const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.getElementById('year').textContent = new Date().getFullYear();

/* Header turns solid navy once the page is scrolled */
const header = document.getElementById('site-header');
const onScroll = () => header.classList.toggle('solid', window.scrollY > 20 || nav.classList.contains('open'));

/* Mobile menu */
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  onScroll();
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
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
  lbImg.src = img.dataset.full || img.src;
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

/* Hero slideshow */
const SLIDE_TIME = 6000;
const slides = [...document.querySelectorAll('.slide')];
const slideCaption = document.getElementById('slide-caption');
const pauseBtn = document.querySelector('.slide-pause');
const dotBox = document.querySelector('.dots');
let slideNow = 0;
let slideWanted = 0;
let slideTimer = 0;
let playing = !calm;

const dots = slides.map((slide, i) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', slide.dataset.caption);
  dot.addEventListener('click', () => goToSlide(i));
  dotBox.append(dot);
  return dot;
});

function loadSlide(i) {
  const img = slides[i].querySelector('img');
  if (img.dataset.src) {
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
  return img.decode().catch(() => {});
}
function markSlide() {
  slides.forEach((slide, i) => {
    slide.classList.toggle('on', i === slideNow);
    slide.setAttribute('aria-hidden', i !== slideNow);
    dots[i].setAttribute('aria-current', i === slideNow);
  });
  slideCaption.textContent = slides[slideNow].dataset.caption;
}
function queueSlide() {
  clearTimeout(slideTimer);
  if (playing) slideTimer = setTimeout(() => goToSlide((slideNow + 1) % slides.length), SLIDE_TIME);
}
async function goToSlide(i) {
  slideWanted = i;
  clearTimeout(slideTimer);
  await loadSlide(i);
  if (slideWanted !== i) return; // another photo was chosen while this one loaded
  slideNow = i;
  markSlide();
  queueSlide();
}
function markPause() {
  pauseBtn.classList.toggle('paused', !playing);
  pauseBtn.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
}
pauseBtn.addEventListener('click', () => {
  playing = !playing;
  markPause();
  queueSlide();
});
markSlide();
markPause();
queueSlide();

/* Reviews slider */
const track = document.getElementById('review-track');
function moveReview(by) {
  const total = track.children.length;
  const stepWidth = track.children[1] ? track.children[1].offsetLeft - track.children[0].offsetLeft : 1;
  const next = (Math.round(track.scrollLeft / stepWidth) + by + total) % total;
  track.scrollTo({ left: next * stepWidth, behavior: calm ? 'auto' : 'smooth' });
}
document.getElementById('rev-prev').addEventListener('click', () => moveReview(-1));
document.getElementById('rev-next').addEventListener('click', () => moveReview(1));

/* Phones: hide the floating WhatsApp button while a section with its own one is on screen */
if ('IntersectionObserver' in window) {
  const waFloat = document.querySelector('.wa-float');
  const onScreen = new Set();
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => onScreen[entry.isIntersecting ? 'add' : 'delete'](entry.target));
    waFloat.classList.toggle('away', onScreen.size > 0);
  }, { rootMargin: '-25% 0px 0px 0px' });
  document.querySelectorAll('#top, #contact').forEach((el) => watcher.observe(el));
}

/* Quote form: opens WhatsApp with the details filled in */
const quote = document.getElementById('quote');
quote.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = (id) => document.getElementById(id).value.trim();
  const text = [
    'Hello AWAN Traders, I would like a quote.',
    '',
    `Name: ${value('q-name')}`,
    `Phone: ${value('q-phone')}`,
    `Service: ${value('q-service')}`,
    `Message: ${value('q-message')}`,
  ].join('\n');
  const url = `https://wa.me/923134093900?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener');

  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'open it here';
  document.getElementById('quote-status').replaceChildren('Press send in WhatsApp to finish. If it did not open, ', link, '.');
});

/* Movement on scroll: skipped when the visitor prefers less motion */
if (!calm && 'IntersectionObserver' in window) {
  const whenSeen = (els, margin, run) => {
    const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      seen.unobserve(entry.target);
      run(entry.target);
    }), { rootMargin: margin });
    els.forEach((el) => seen.observe(el));
  };

  const risers = [...document.querySelectorAll('.stats li, .section h2, .section .lead, .split > *, .filters, .service, .gallery li, .clients li, .points li, .why li, .review-track, .contact > *')]
    .filter((el) => !el.parentElement.closest('.split > *, .contact > *'));
  risers.forEach((el) => {
    el.classList.add('reveal');
    if (el.matches('li, .service')) {
      el.style.setProperty('--delay', `${([...el.parentElement.children].indexOf(el) % 4) * 0.07}s`);
    }
  });
  whenSeen(risers, '0px 0px -8% 0px', (el) => el.classList.add('in'));

  const counters = [...document.querySelectorAll('[data-count]')];
  counters.forEach((el) => { el.textContent = `0${el.dataset.suffix}`; });
  whenSeen(counters, '0px 0px -8% 0px', (el) => {
    const goal = Number(el.dataset.count);
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(Math.max((now - start) / 1400, 0), 1);
      el.textContent = Math.round(goal * (1 - (1 - t) ** 3)) + el.dataset.suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
