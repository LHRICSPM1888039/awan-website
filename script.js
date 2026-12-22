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
/* The gallery thumbnail shows at once (softened if it is small), the sharp copy from
   images/lightbox fades in when it has loaded, and the next two and previous one load
   in the background. A spinner appears only if a photo takes longer than 300ms. */
const lightbox = document.getElementById('lightbox');
const lbFigure = lightbox.querySelector('figure');
const lbFrame = document.getElementById('lb-frame');
const lbThumb = document.getElementById('lb-thumb');
const lbImg = document.getElementById('lb-img');
const lbSpin = document.getElementById('lb-spin');
const lbCap = document.getElementById('lb-cap');
const phone = window.matchMedia('(max-width: 760px)');
const preloaded = new Map();
let current = null;
let showing = 0;
let spinTimer = 0;

/* Which files suit this screen, and how wide the photo will be drawn (the same sum as .lb-frame in style.css) */
function sourcesFor(li) {
  const img = li.querySelector('img');
  let files = (img.dataset.lbSrcset || '').split(',').map((s) => s.trim().split(/\s+/))
    .filter(([url]) => url).map(([url, w]) => ({ url, w: parseInt(w, 10) }));
  // The width and height attributes give the photo's shape (img.width would give the cropped tile's)
  const w = parseInt(img.getAttribute('width'), 10);
  const h = parseInt(img.getAttribute('height'), 10);
  if (!files.length) files = [{ url: img.currentSrc || img.src, w: img.naturalWidth || w }];
  files.sort((a, b) => a.w - b.w);
  const widest = files[files.length - 1].w;
  if (phone.matches) files = files.slice(0, 1); // phones get the 800px copy
  const ratio = (w && h) ? w / h : (img.naturalWidth / img.naturalHeight || 4 / 3);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const room = parseFloat(getComputedStyle(lightbox).getPropertyValue('--lb-room')) * rem;
  const drawn = Math.round(Math.min(lbFigure.clientWidth || window.innerWidth, widest, (window.innerHeight - room) * ratio));
  return {
    srcset: files.map((f) => `${f.url} ${f.w}w`).join(', '),
    sizes: `${drawn}px`,
    src: files[files.length - 1].url,
    ratio,
    widest,
    drawn,
  };
}
function setSources(target, s) {
  target.sizes = s.sizes;
  target.srcset = s.srcset;
  target.src = s.src;
}
function preload(li) {
  const s = sourcesFor(li);
  const key = `${s.srcset}|${s.sizes}`;
  if (preloaded.has(key)) return;
  const im = new Image();
  im.fetchPriority = 'low';
  setSources(im, s);
  im.decode().catch(() => {});
  preloaded.set(key, im); // keeps the request alive
}

function show(li) {
  const img = li.querySelector('img');
  const s = sourcesFor(li);
  const ticket = ++showing;
  current = li;
  clearTimeout(spinTimer);
  lbSpin.hidden = true;
  lbFrame.style.setProperty('--lb-ar', s.ratio);
  lbFrame.style.setProperty('--lb-w', `${s.widest}px`);
  lbCap.textContent = li.querySelector('span').textContent;

  // The thumbnail is already in memory, so it appears straight away
  const thumbReady = img.complete && img.naturalWidth > 0;
  lbThumb.hidden = !thumbReady;
  if (thumbReady) {
    lbThumb.src = img.currentSrc || img.src;
    lbThumb.classList.toggle('soft', img.naturalWidth < s.drawn * (window.devicePixelRatio || 1) * 0.75);
  }

  lbImg.classList.remove('ready');
  lbImg.alt = img.alt;
  lbImg.fetchPriority = 'high';
  setSources(lbImg, s);
  const reveal = () => {
    if (ticket !== showing) return;
    clearTimeout(spinTimer);
    lbSpin.hidden = true;
    lbImg.classList.add('ready');
  };
  lbImg.decode().then(reveal, () => {
    if (lbImg.complete && lbImg.naturalWidth) reveal();
    else if (ticket === showing) { clearTimeout(spinTimer); lbSpin.hidden = true; }
  });
  spinTimer = setTimeout(() => { if (ticket === showing) lbSpin.hidden = false; }, 300);

  const visible = items.filter((x) => !x.hidden);
  const at = visible.indexOf(li);
  [1, 2, -1].forEach((by) => {
    const next = visible[(at + by + visible.length) % visible.length];
    if (next !== li) preload(next);
  });
}
function step(by) {
  const visible = items.filter((li) => !li.hidden);
  show(visible[(visible.indexOf(current) + by + visible.length) % visible.length]);
}

items.forEach((li) => li.querySelector('button').addEventListener('click', () => {
  lightbox.showModal(); // open first so the frame can be measured
  show(li);
}));
lightbox.addEventListener('close', () => {
  showing++;
  clearTimeout(spinTimer);
  lbSpin.hidden = true;
});
lightbox.querySelector('.lb-close').addEventListener('click', () => lightbox.close());
lightbox.querySelector('.lb-prev').addEventListener('click', () => step(-1));
lightbox.querySelector('.lb-next').addEventListener('click', () => step(1));
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox || e.target.tagName === 'FIGURE') lightbox.close();
});
lightbox.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
});

/* Swipe left or right on touch screens (one finger, mostly sideways, not while zoomed in) */
let touchX = null;
let touchY = 0;
lightbox.addEventListener('touchstart', (e) => {
  touchX = e.touches.length === 1 ? e.touches[0].clientX : null;
  touchY = e.touches.length === 1 ? e.touches[0].clientY : 0;
}, { passive: true });
lightbox.addEventListener('touchend', (e) => {
  if (touchX === null || e.touches.length) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  touchX = null;
  if (window.visualViewport && window.visualViewport.scale > 1.01) return;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
}, { passive: true });
lightbox.addEventListener('touchcancel', () => { touchX = null; }, { passive: true });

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
