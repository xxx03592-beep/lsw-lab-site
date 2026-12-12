// Mobile nav toggle
const toggle = document.querySelector('.nav-toggle');
toggle.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  toggle.setAttribute('aria-expanded', open);
});
document.querySelectorAll('.nav a').forEach((a) =>
  a.addEventListener('click', () => {
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', false);
  })
);

// Placeholder play buttons toggle state
document.querySelectorAll('.play').forEach((b) =>
  b.addEventListener('click', () => {
    b.classList.toggle('playing');
    b.textContent = b.classList.contains('playing') ? '❚❚' : '▶';
  })
);

// Footer clock (Seoul time)
const clock = document.getElementById('clock');
setInterval(() => {
  clock.textContent = 'Seoul, ' + new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Seoul', hour12: false });
}, 1000);

// Reveal sections on scroll
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
  { threshold: 0.1 }
);
document.querySelectorAll('.section .container > *, .stat, .card, .play-step').forEach((el) => {
  el.classList.add('reveal');
  io.observe(el);
});

// Small motions shared with the Lookbook and Meta Ads pages (after exp.fiddle.digital). The resting page is unchanged
if (!window.LF_MOTION_OFF) {
  // calls fn once, the first time each element is properly in view
  const onceSeen = (els, fn) => {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { seen.unobserve(e.target); fn(e.target); }
    }), { threshold: 0.4 });
    els.forEach((el) => seen.observe(el));
  };

  // Headings come into focus like a lens: blurred, with colour fringes that close up (styles.css .lf-focus)
  const heads = document.querySelectorAll('.lf-h2, .final-cta .huge, .wordmark');
  heads.forEach((el) => el.classList.add('lf-focus'));
  onceSeen(heads, (el) => el.classList.add('is-in'));

  // Small mono labels decode, as the project names do on the other two pages (spaces stay, so the line never changes width)
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*';
  onceSeen(document.querySelectorAll('.lf-sec__head > .lf-label, .lf-why2 > .lf-label, .lf-step > .lf-label, .lf-plan__head > .lf-label, #receipts .eyebrow'), (el) => {
    const text = el.textContent, start = performance.now();
    const run = (now) => {
      const p = Math.min((now - start) / 600, 1);
      el.textContent = [...text].map((c, i) => (i < p * text.length || /\s/.test(c) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
      if (p < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  });

  // Columns trail the scroll, each on its own spring (left tightest), overshoot a little and line up again
  const PULL = [16, 14, 12, 10.5]; // spring rate per column
  const MAX = 22;                  // px a column may trail
  const cols = ['.lf-grid--2', '.lf-steps', '.lf-why2'].flatMap((s) => [...document.querySelectorAll(s)]).flatMap((group) =>
    [...group.children].filter((el) => !el.matches('.lf-label')).map((el, k) => ({ el, w: PULL[k], x: 0, v: 0, near: false })));
  const nearby = new IntersectionObserver((entries) => entries.forEach((e) => { cols.find((c) => c.el === e.target).near = e.isIntersecting; }), { rootMargin: '25%' });
  cols.forEach((c) => nearby.observe(c.el));
  let lastY = scrollY, lastT = 0, raf = 0;
  const trail = (now) => {
    const dt = Math.min((now - lastT) / 1000, 1 / 30);
    const dy = scrollY - lastY;
    lastT = now; lastY = scrollY;
    let moving = dy !== 0;
    cols.forEach((c) => {
      if (!c.near) { if (c.x) { c.x = c.v = 0; c.el.style.translate = ''; } return; }
      c.x = Math.max(-MAX, Math.min(MAX, c.x + dy * 0.16));
      c.v += (-c.w * c.w * c.x - 1.2 * c.w * c.v) * dt;
      c.x += c.v * dt;
      if (Math.abs(c.x) < 0.1 && Math.abs(c.v) < 4) c.x = c.v = 0; else moving = true;
      c.el.style.translate = c.x ? `0 ${c.x.toFixed(2)}px` : '';
    });
    raf = moving ? requestAnimationFrame(trail) : 0;
  };
  addEventListener('scroll', () => { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(trail); } }, { passive: true });
}

// Receipts: "Active, to" always names the current month, in Seoul (the HTML keeps a fixed one for when JavaScript is off)
document.getElementById('receipts-month').textContent = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'Asia/Seoul' }).replace(' ', '\u00a0');

// Receipts: the figures appear one by one once most of the box is in view (styles.css .adrow.is-seen)
document.querySelectorAll('.adrow').forEach((el) => {
  new IntersectionObserver(([e], o) => e.isIntersecting && (el.classList.add('is-seen'), o.disconnect()), { threshold: 0.6 }).observe(el);
});

// Background tint follows scroll: blends between palette stops from top to bottom of the page
// Page background (styles.css --page-bg) at the top, middle and bottom of the page:
// base, then the left / right / top / bottom edge colours. The first stop is sampled from the reference.
const BG_VARS = ['--bg-base', '--bg-l', '--bg-r', '--bg-t', '--bg-b'];
const PALETTE = [
  ['#C6C1D0', '#ECC6D6', '#C6CCF4', '#C3B4F4', '#93DCE0'], // first screen: pink / periwinkle sides, purple top, teal bottom
  ['#C7C2CF', '#B4E3D3', '#EEC2DC', '#E3C4EC', '#C3C3F4'], // mint / pink, lavender below
  ['#C4C3D1', '#C2CCF6', '#DBC2F2', '#B8E1D9', '#F0C7D8'], // sky / violet, rose below
];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => 'rgb(' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(',') + ')';
const rootStyle = document.documentElement.style;
let tintQueued = false;
function tint() {
  tintQueued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  const pos = p * (PALETTE.length - 1);
  const i = Math.min(PALETTE.length - 2, Math.floor(pos));
  const t = pos - i;
  const [from, to] = [PALETTE[i], PALETTE[i + 1]];
  BG_VARS.forEach((name, k) => rootStyle.setProperty(name, mix(from[k], to[k], t)));
}
// Header: clean edge under the nav at the very top, the usual fade once the page has scrolled (styles.css .has-mc .header::before)
const markScrolled = () => document.body.classList.toggle('is-scrolled', scrollY > 0);
addEventListener('scroll', () => { markScrolled(); if (!tintQueued) { tintQueued = true; requestAnimationFrame(tint); } }, { passive: true });
markScrolled();
tint();

// What we make blind cards: the Lookbook count comes from site-data.js (Meta Ads shows "3 case studies", written in index.html); on touch screens the strips rise once
// when a card is 70% in view and drop again 1.5s after they are all up (a tap still follows the card's link)
const blinds = [...document.querySelectorAll('.lf-blind')];
if (typeof META_COLUMNS !== 'undefined') {
  const setCount = (key, text) => document.querySelectorAll(`[data-count="${key}"]`).forEach((el) => (el.textContent = text));
  setCount('lookbook', `${LOOKBOOK_SETS.length} lookbooks`);
}
if (blinds.length && matchMedia('(hover: none)').matches && !window.LF_MOTION_OFF) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.add('is-open');
    setTimeout(() => e.target.classList.remove('is-open'), 600 + 5 * 45 + 1500);
  }), { threshold: 0.7 });
  blinds.forEach((b) => io.observe(b));
}

// FAQ accordion: opening one item closes the others (name="faq" does this in new browsers; this covers older ones)
const faqItems = [...document.querySelectorAll('.lf-faq details')];
faqItems.forEach((d) => d.addEventListener('toggle', () => {
  if (d.open) faqItems.forEach((o) => { if (o !== d && o.open) o.open = false; });
}));

// FAQ before/after slider: press or drag anywhere on the image to move the handle (vertical swipes still
// scroll the page on phones); the hidden range input gives arrow-key control and a label for screen readers
const ba = document.getElementById('lf-ba');
if (ba) {
  const range = ba.querySelector('.lf-ba__range');
  // sweeps each time the image scrolls into view, until the visitor moves the handle themselves
  const sweep = new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.6) ba.classList.add('is-sweeping');
    else if (!e.isIntersecting) ba.classList.remove('is-sweeping');
  }, { threshold: [0, 0.6] });
  sweep.observe(ba);
  const set = (pct) => {
    sweep.disconnect();
    ba.classList.remove('is-sweeping');
    pct = Math.min(100, Math.max(0, pct));
    ba.style.setProperty('--pos', pct + '%');
    range.value = Math.round(pct);
  };
  const fromX = (x) => { const r = ba.getBoundingClientRect(); set(((x - r.left) / r.width) * 100); };
  let dragging = false;
  // a mouse moves the handle at once; a finger only once it moves sideways, so a vertical swipe just scrolls
  ba.addEventListener('pointerdown', (e) => {
    dragging = true;
    if (e.pointerType === 'mouse') { ba.setPointerCapture(e.pointerId); fromX(e.clientX); }
  });
  ba.addEventListener('pointermove', (e) => { if (dragging && (e.pointerType === 'mouse' || e.movementX !== 0)) fromX(e.clientX); });
  const stop = () => { dragging = false; };
  ba.addEventListener('pointerup', stop);
  ba.addEventListener('pointercancel', stop);
  range.addEventListener('input', () => set(+range.value));
}
