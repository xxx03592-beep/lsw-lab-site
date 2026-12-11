// Mockup: Meta Ads results as a pinned vertical stack.
// Scroll (wheel, touch, keys) moves through the nine creatives; cards follow with a lag, stretch with speed
// and snap to the nearest one when you stop. CTR values are the live page's [ ] placeholders.
const PROJECTS = [
  { name: 'Necklace', avg: 1.3, cycles: [['p1-cycle-01', 1.4], ['p1-cycle-02', 2.1], ['p1-cycle-03', 1.9]] },
  { name: 'Rings',    avg: 1.3, cycles: [['p2-cycle-01', 1.4], ['p2-cycle-02', 2.1], ['p2-cycle-03', 1.9, 'video']] },
  { name: 'Slippers', avg: 1.3, cycles: [['p3-cycle-01', 1.4], ['p3-cycle-02', 2.1], ['p3-cycle-03', 1.9, 'video']] },
];
const items = PROJECTS.flatMap((p, pi) => p.cycles.map(([file, ctr, kind], ci) => ({ file, ctr, kind, avg: p.avg, proj: p.name, pi, ci })));
const N = items.length;
const MAXCTR = Math.max(...items.map((i) => i.ctr)) * 1.1;

const stack = document.querySelector('.mk-stack');
const vtitle = document.querySelector('.mk-vtitle');
const numEl = document.querySelector('.mk-readout__num');
const vsEl = document.querySelector('.mk-readout__vs');
const rail = document.querySelector('.mk-rail');
const projEl = document.querySelector('.mk-foot__proj');
const countEl = document.querySelector('.mk-foot__count');
const pad = (n) => String(n).padStart(2, '0');

// Cards
const cards = items.map((it, i) => {
  const fig = document.createElement('figure');
  fig.className = 'mk-card';
  fig.innerHTML = (it.kind === 'video'
    ? `<video src="/images/results/${it.file}.mp4" muted loop playsinline preload="metadata"></video>`
    : `<img src="/images/results/${it.file}-600.webp" alt="" ${i > 2 ? 'loading="lazy"' : ''}>`) +
    `<span class="mk-card__tag mono">C${pad(it.ci + 1)}</span>`;
  stack.append(fig);
  return fig;
});

// Rail: one tick per creative, its length is the CTR
const ticks = items.map((it, i) => {
  const li = document.createElement('li');
  if (i > 0 && it.ci === 0) li.className = 'is-gap';
  li.innerHTML = `<span>${it.ctr.toFixed(1)}</span><button type="button" style="width:${Math.round((it.ctr / MAXCTR) * 56)}px" aria-label="${it.proj}, cycle ${it.ci + 1}: [${it.ctr}%] link CTR"></button>`;
  li.querySelector('button').addEventListener('click', () => go(i));
  rail.append(li);
  return li;
});

// Page height: one screen per creative, so the browser's own scrolling drives it
const spacer = document.querySelector('.mk-spacer');
const step = () => innerHeight;
const size = () => { spacer.style.height = `${(N - 1) * step() + innerHeight}px`; };
size();
addEventListener('resize', size);
const go = (i) => scrollTo({ top: i * step(), behavior: 'smooth' });

// Text scramble (same feel as the Lookbook title)
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*';
const scramblers = new Map();
function scramble(el, text, ms = 450) {
  const id = (scramblers.get(el) || 0) + 1;
  scramblers.set(el, id);
  const t0 = performance.now();
  const run = (now) => {
    if (scramblers.get(el) !== id) return;
    const p = Math.min((now - t0) / ms, 1);
    const shown = Math.floor(p * text.length);
    el.textContent = text.split('').map((c, k) => (k < shown || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    if (p < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}

// CTR readout counts from the previous value to the new one
let shownCtr = 0;
let countId = 0;
function countTo(to) {
  const from = shownCtr;
  const id = ++countId;
  const t0 = performance.now();
  const run = (now) => {
    if (id !== countId) return;
    const p = Math.min((now - t0) / 700, 1);
    const e = 1 - Math.pow(1 - p, 3);
    shownCtr = from + (to - from) * e;
    numEl.textContent = `[${shownCtr.toFixed(1)}%]`;
    if (p < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}

let active = -1;
function setActive(i) {
  if (i === active) return;
  active = i;
  const it = items[i];
  scramble(vtitle, `${it.proj.toUpperCase()} C${pad(it.ci + 1)}`);
  scramble(projEl, `Client project ${pad(it.pi + 1)}`, 300);
  countEl.textContent = `${pad(i + 1)} / ${pad(N)}`;
  const d = it.ctr - it.avg;
  vsEl.textContent = `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%p vs avg [${it.avg}%]`;
  countTo(it.ctr);
  ticks.forEach((t, k) => t.classList.toggle('is-on', k === i));
  cards.forEach((c, k) => { const v = c.querySelector('video'); if (v) (k === i ? v.play().catch(() => {}) : v.pause()); });
}

// The sticky part: cards trail the scroll position, stretch with speed, then settle
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let pos = scrollY / step();
let vel = 0;
function frame() {
  const target = scrollY / step();
  const prev = pos;
  pos = reduce ? target : pos + (target - pos) * 0.12;
  vel = vel * 0.8 + (pos - prev) * 0.2 * 60; // smoothed cards-per-second
  const gapY = cards[0].offsetHeight * 0.96;
  const stretch = Math.min(Math.abs(vel) * 0.06, 0.22);
  cards.forEach((c, i) => {
    const d = i - pos;
    if (Math.abs(d) > 2.5) { c.style.visibility = 'hidden'; return; }
    c.style.visibility = '';
    const s = 1 - Math.min(Math.abs(d), 1.5) * 0.14;
    // stretch along the scroll, a little thinner across it; the card leading the motion stretches most
    const sy = s * (1 + stretch), sx = s * (1 - stretch * 0.35);
    c.style.transform = `translate(-50%, -50%) translateY(${d * gapY}px) scale(${sx}, ${sy})`;
    c.style.zIndex = String(10 - Math.round(Math.abs(d) * 2));
    c.style.opacity = String(1 - Math.min(Math.abs(d), 1.5) * 0.35); // neighbours step back
    c.style.borderRadius = `${22 + stretch * 60}px`;
  });
  setActive(Math.max(0, Math.min(N - 1, Math.round(pos))));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Snap to the nearest creative when scrolling stops
let snapT;
addEventListener('scroll', () => {
  clearTimeout(snapT);
  snapT = setTimeout(() => {
    const i = Math.round(scrollY / step());
    if (Math.abs(scrollY - i * step()) > 2) go(i);
  }, 140);
}, { passive: true });

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(Math.min(N - 1, active + 1)); }
  if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(Math.max(0, active - 1)); }
});
