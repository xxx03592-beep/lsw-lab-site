// Mockup: Meta Ads results, one brand per screen with its three cycles side by side.
// One wheel tick, swipe or arrow key moves one brand. Each card of a row trails at its own speed (left first),
// so a moving row bends and stretches, then settles. The rows above and below show a 28px sliver.
// Values are the live page's [ ] placeholders.
const PROJECTS = [
  { name: 'Necklace', avg: 1.3, cycles: [['p1-cycle-01', 1.4], ['p1-cycle-02', 2.1], ['p1-cycle-03', 1.9]] },
  { name: 'Rings',    avg: 1.3, cycles: [['p2-cycle-01', 1.4], ['p2-cycle-02', 2.1], ['p2-cycle-03', 1.9, 'video']] },
  { name: 'Slippers', avg: 1.3, cycles: [['p3-cycle-01', 1.4], ['p3-cycle-02', 2.1], ['p3-cycle-03', 1.9, 'video']] },
];
const N = PROJECTS.length;
const FOLLOW = [0.25, 0.22, 0.19]; // spring pull per card: left first, right last
const DAMP = 0.55;                  // < 1 lets each card overshoot a little and spring back (the recoil)
const PEEK = 25;                    // px of the brand above / below left in view
const SET_GAP = 96;                 // space between this brand's cards and the next brand's, so sets read apart
const NEIGHBOUR = 0.88;             // scale of the brands above and below
const pad = (n) => String(n).padStart(2, '0');

const root = document.body;
const stack = document.querySelector('.mk-stack');
const header = document.querySelector('.header');
const vtitle = document.querySelector('.mk-vtitle');
// Left side, two candidates: default = "before → best" CTR as big type; ?side=chart = a small line chart
const SIDE = new URLSearchParams(location.search).get('side') === 'chart' ? 'chart' : 'numbers';
const spark = document.querySelector('.mk-spark');
const ALL = PROJECTS.flatMap((p) => [p.avg, ...p.cycles.map((c) => c[1])]);
const LO = Math.min(...ALL) * 0.8, HI = Math.max(...ALL) * 1.08; // one scale for every brand, so heights compare
document.body.classList.add(`side-${SIDE}`);
function drawSpark(p) {
  const W = 72, H = 220, y = (v) => H - ((v - LO) / (HI - LO)) * H;
  const pts = p.cycles.map((c, k) => [(k / (p.cycles.length - 1)) * W, y(c[1])]);
  const best = Math.max(...p.cycles.map((c) => c[1]));
  spark.innerHTML = `
    <svg viewBox="-6 -10 ${W + 12} ${H + 20}" width="${W + 12}" height="${H + 20}" aria-hidden="true">
      <line class="mk-spark__avg" x1="-6" x2="${W + 6}" y1="${y(p.avg)}" y2="${y(p.avg)}"/>
      <polyline class="mk-spark__line" pathLength="1" points="${pts.map((q) => q.join(',')).join(' ')}"/>
      ${pts.map((q, k) => `<circle class="mk-spark__dot${p.cycles[k][1] === best ? ' is-best' : ''}" cx="${q[0]}" cy="${q[1]}" r="4"/>`).join('')}
    </svg>
    <p class="mk-spark__best">[${best}%]</p>
    <p class="mk-spark__note"><span>Best link CTR</span><span>vs&nbsp;[${p.avg}%] before</span></p>`;
  requestAnimationFrame(() => spark.classList.add('is-drawn'));
  spark.classList.remove('is-drawn');
}
const projEl = document.querySelector('.mk-foot__proj');
const footEl = document.querySelector('.mk-foot');
const countEl = document.querySelector('.mk-foot__count');
const fillEl = document.querySelector('.mk-bar i');
document.querySelector('.mk-total').textContent = pad(N);

// Rows: one per brand, three cycle cards each; everything about a cycle sits on its photo
const rows = PROJECTS.map((p, pi) => {
  const row = document.createElement('div');
  row.className = 'mk-row';
  const best = p.cycles.reduce((b, c, k) => (c[1] > p.cycles[b][1] ? k : b), 0);
  row.innerHTML = p.cycles.map(([file, ctr, kind], ci) => {
    const d = ctr - p.avg;
    return `
    <figure class="mk-cycle${ci === best ? ' is-best' : ''}">
      <div class="mk-cycle__media">
        ${kind === 'video'
          ? `<video src="/images/results/${file}.mp4" muted loop playsinline preload="metadata" aria-label="${p.name}, cycle ${ci + 1} video ad"></video>`
          : `<img src="/images/results/${file}-1200.webp" alt="${p.name}, cycle ${ci + 1} ad creative" ${pi ? 'loading="lazy"' : ''}>`}
        <div class="mk-cycle__top mono"><span>Cycle ${pad(ci + 1)}</span>${ci === best ? '<b>Highest</b>' : ''}</div>
        <figcaption class="mk-cycle__over">
          <p class="mono">Link CTR</p>
          <p class="mk-cycle__num" data-v="${ctr}">[0.0%]</p>
          <p class="mono mk-cycle__vs">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%p vs avg</p>
        </figcaption>
      </div>
    </figure>`;
  }).join('');
  stack.append(row);
  return { row, cards: [...row.children], nums: [...row.querySelectorAll('.mk-cycle__num')], counted: false };
});

// Layout: the card height fills the space under the header minus the two slivers and gaps,
// unless the width runs out first (three cards plus side gutters)
let L = { top: 0, avail: 0, h: 0, rowGap: 0 };
const spacer = document.querySelector('.mk-spacer');
function layout() {
  const vw = document.documentElement.clientWidth; // without the scrollbar, like the stage the cards centre in
  const phone = vw <= 760;
  const gap = phone ? 8 : 24;
  const top = header.offsetHeight;
  const avail = innerHeight - top;
  const gutter = phone ? 16 : 112; // room for the vertical brand name (kept on the right too, so the row stays centred)
  // cards may shrink so the set gap stays wide: sliver + gap above and below the row
  const wByH = (avail - 2 * (PEEK + SET_GAP)) * 9 / 16;
  const wByW = (vw - 2 * gutter - 2 * gap) / 3;
  const w = Math.floor(Math.min(wByH * 1.2, wByW)); // cards 20% bigger than the height allows; the screen width still caps them
  const h = w * 16 / 9;
  // the neighbour (scaled) has its near edge exactly PEEK px inside the screen
  L = { top, avail, h, rowGap: avail / 2 + (NEIGHBOUR * h) / 2 - PEEK };
  // Two cards of one column move together, so the space between them stays this (minus their stretch);
  // cap the stretch so it never eats more than this space less 8px: images never touch
  L.maxLag = Math.max(0, (L.rowGap - (h * (1 + NEIGHBOUR)) / 2 - 8) / h);
  const mid = top + avail / 2;
  const rowW = 3 * w + 2 * gap;
  root.style.setProperty('--card-w', `${w}px`);
  root.style.setProperty('--top', `${top}px`);
  root.style.setProperty('--peek', `${PEEK}px`);
  root.style.setProperty('--row-top', `${mid - h / 2}px`);
  root.style.setProperty('--row-bottom', `${mid + h / 2}px`);
  root.style.setProperty('--row-left', `${(vw - rowW) / 2}px`);
  root.style.setProperty('--row-w', `${rowW}px`);
  rows.forEach((r) => { r.row.style.top = `${mid}px`; });
  spacer.style.height = `${N * innerHeight}px`;
}
layout();
addEventListener('resize', layout);

// Jump straight there: the cards trailing behind (FOLLOW) is the motion, a smooth scroll would hide it
const go = (i) => scrollTo({ top: Math.max(0, Math.min(N - 1, i)) * innerHeight, behavior: 'instant' });

// Text scramble, same feel as the Lookbook title
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*';
const runs = new Map();
function scramble(el, text, ms = 450) {
  const id = (runs.get(el) || 0) + 1;
  runs.set(el, id);
  const t0 = performance.now();
  const step = (now) => {
    if (runs.get(el) !== id) return;
    const p = Math.min((now - t0) / ms, 1);
    const shown = Math.floor(p * text.length);
    el.textContent = text.split('').map((c, k) => (k < shown || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// CTR on each card counts up the first time its brand arrives, left card first
function countRow(r) {
  if (r.counted) return;
  r.counted = true;
  r.nums.forEach((el, k) => {
    const to = Number(el.dataset.v);
    const t0 = performance.now() + k * 140;
    const step = (now) => {
      const p = Math.min(Math.max((now - t0) / 800, 0), 1);
      el.textContent = `[${(to * (1 - Math.pow(1 - p, 3))).toFixed(1)}%]`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

let active = -1;
function setActive(i) {
  if (i === active) return;
  active = i;
  const p = PROJECTS[i];
  if (SIDE === 'chart') drawSpark(p);
  else scramble(vtitle, `[${p.avg}%] → [${Math.max(...p.cycles.map((c) => c[1]))}%]`);
  projEl.innerHTML = `Client project ${pad(i + 1)}&nbsp;· <b class="mk-foot__brand">[Brand]</b>`;
  countEl.textContent = pad(i + 1);
  fillEl.style.width = `${((i + 1) / N) * 100}%`;
  rows.forEach((r, k) => r.row.querySelectorAll('video').forEach((v) => (k === i ? v.play().catch(() => {}) : v.pause())));
  countRow(rows[i]);
}

// Each card keeps its own lagging position; the gap between where it is and where it should be
// stretches it along the scroll and squeezes it across
// Mockup: motion always on so it can be judged (this PC reports reduced motion). The real page must honour prefers-reduced-motion.
const reduce = false;
const pos = [0, 1, 2].map(() => scrollY / innerHeight);
const vel = [0, 0, 0];
function frame() {
  const target = scrollY / innerHeight;
  pos.forEach((p, k) => {
    if (reduce) { pos[k] = target; vel[k] = 0; return; }
    vel[k] = (vel[k] + (target - p) * FOLLOW[k]) * DAMP;
    pos[k] = p + vel[k];
  });
  rows.forEach((r, ri) => {
    r.cards.forEach((c, k) => {
      const d = ri - pos[k];
      if (Math.abs(d) > 1.5) { c.style.visibility = 'hidden'; return; }
      c.style.visibility = '';
      const lag = Math.min(Math.abs(target - pos[k]) * 0.12, 0.06, L.maxLag); // stretch: at most 6% taller, never into the next card
      const s = 1 - Math.min(Math.abs(d), 1) * (1 - NEIGHBOUR);
      c.style.transform = `translateY(${d * L.rowGap}px) scale(${s * (1 - lag * 0.4)}, ${s * (1 + lag)})`;
      c.style.opacity = String(1 - Math.min(Math.abs(d), 1) * 0.45);
      c.classList.toggle('is-lens', Math.abs(d) > 0.5);
      c.style.setProperty('--text', String(Math.max(0, 1 - Math.abs(d) * 2))); // labels fade out halfway to the neighbour spot
    });
  });
  setActive(Math.max(0, Math.min(N - 1, Math.round(target))));
  // project line only once every card has stopped
  footEl.classList.toggle('is-shown', pos.every((p, k) => Math.abs(target - p) < 0.002 && Math.abs(vel[k]) < 0.001));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// One gesture = one brand. Wheel, trackpad and touch all page instead of scrolling freely;
// a short lock swallows the rest of a trackpad flick so it does not skip two brands
let lockUntil = 0;
const page = (dir) => {
  const now = performance.now();
  if (now < lockUntil) return;
  lockUntil = now + 700;
  go(Math.round(scrollY / innerHeight) + dir);
};
addEventListener('wheel', (e) => {
  e.preventDefault();
  if (Math.abs(e.deltaY) < 2) return;
  page(Math.sign(e.deltaY));
}, { passive: false });

let touchY = null;
addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (touchY !== null) e.preventDefault(); }, { passive: false });
addEventListener('touchend', (e) => {
  if (touchY === null) return;
  const dy = touchY - e.changedTouches[0].clientY;
  touchY = null;
  if (Math.abs(dy) > 24) page(Math.sign(dy));
});

addEventListener('keydown', (e) => {
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); page(1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); page(-1); }
});

// Scrollbar drags still land on a brand
let snapT;
addEventListener('scroll', () => {
  clearTimeout(snapT);
  snapT = setTimeout(() => {
    const i = Math.round(scrollY / innerHeight);
    if (Math.abs(scrollY - i * innerHeight) > 2) go(i);
  }, 160);
}, { passive: true });
