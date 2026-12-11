// Mockup: Meta Ads results, one brand per screen with its three cycles side by side.
// One wheel tick, swipe or arrow key moves one brand. Each card of a row trails at its own speed (left first),
// so a moving row bends and stretches, then settles. The rows above and below show a 28px sliver.
// Values are the live page's [ ] placeholders.
const PROJECTS = [
  { name: 'Necklace', avg: 1.3, cycles: [['p1-cycle-01', 1.4], ['p1-cycle-02', 2.1], ['p1-cycle-03', 1.9]] },
  { name: 'Rings',    avg: 1.3, cycles: [['p2-cycle-01', 1.4], ['p2-cycle-02', 2.1], ['p2-cycle-03', 1.9, 'video']] },
  { name: 'Slippers', avg: 1.3, cycles: [['p3-cycle-01', 1.4], ['p3-cycle-02', 2.1], ['p3-cycle-03', 1.9, 'video']] },
];
const WEEKS = ['Wk 1–2', 'Wk 3–4', 'Wk 5–6'];
const N = PROJECTS.length;
const MAXCTR = Math.max(...PROJECTS.flatMap((p) => p.cycles.map((c) => c[1]))) * 1.1;
const FOLLOW = [0.16, 0.12, 0.085]; // how fast each card of a row catches up: left first, right last
const PEEK = 28;                    // px of the brand above / below left in view
const SET_GAP = 96;                 // space between this brand's cards and the next brand's, so sets read apart
const NEIGHBOUR = 0.88;             // scale of the brands above and below
const pad = (n) => String(n).padStart(2, '0');

const root = document.body;
const stack = document.querySelector('.mk-stack');
const header = document.querySelector('.header');
const vtitle = document.querySelector('.mk-vtitle');
const rail = document.querySelector('.mk-rail');
const projEl = document.querySelector('.mk-foot__proj');
const avgEl = document.querySelector('.mk-foot__avg');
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
        <div class="mk-cycle__top mono"><span>Cycle ${pad(ci + 1)}<span class="mk-wk">&nbsp;· ${WEEKS[ci]}</span></span>${ci === best ? '<b>Highest</b>' : ''}</div>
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

// Rail: a group per brand, a tick per cycle, plus the account-average hairline
const groups = PROJECTS.map((p, pi) => {
  const li = document.createElement('li');
  const w = (v) => Math.round((v / MAXCTR) * 64);
  li.innerHTML = `<button class="mk-rail__group" type="button" aria-label="${p.name}: cycles ${p.cycles.map((c) => `[${c[1]}%]`).join(', ')} vs [${p.avg}%] before">` +
    p.cycles.map((c) => `<span class="mk-rail__tick" style="width:${w(c[1])}px"></span>`).join('') +
    `<span class="mk-rail__avg" style="right:${w(p.avg)}px"></span></button>`;
  li.querySelector('button').addEventListener('click', () => go(pi));
  rail.append(li);
  return li.firstElementChild;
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
  const gutter = phone ? 16 : 112; // room for the vertical brand name and the rail
  // cards may shrink so the set gap stays wide: sliver + gap above and below the row
  const wByH = (avail - 2 * (PEEK + SET_GAP)) * 9 / 16;
  const wByW = (vw - 2 * gutter - 2 * gap) / 3;
  const w = Math.floor(Math.min(wByH * 1.2, wByW)); // cards 20% bigger than the height allows; the screen width still caps them
  const h = w * 16 / 9;
  // the neighbour (scaled) has its near edge exactly PEEK px inside the screen
  L = { top, avail, h, rowGap: avail / 2 + (NEIGHBOUR * h) / 2 - PEEK };
  const mid = top + avail / 2;
  const rowW = 3 * w + 2 * gap;
  root.style.setProperty('--card-w', `${w}px`);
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
  scramble(vtitle, p.name.toUpperCase());
  scramble(projEl, `Client project ${pad(i + 1)} · [Brand]`, 300);
  avgEl.textContent = `Before Leeframes [${p.avg}%] link CTR`;
  countEl.textContent = pad(i + 1);
  fillEl.style.width = `${((i + 1) / N) * 100}%`;
  groups.forEach((g, k) => g.classList.toggle('is-on', k === i));
  rows.forEach((r, k) => r.row.querySelectorAll('video').forEach((v) => (k === i ? v.play().catch(() => {}) : v.pause())));
  countRow(rows[i]);
}

// Each card keeps its own lagging position; the gap between where it is and where it should be
// stretches it along the scroll and squeezes it across
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pos = [0, 1, 2].map(() => scrollY / innerHeight);
function frame() {
  const target = scrollY / innerHeight;
  pos.forEach((p, k) => { pos[k] = reduce ? target : p + (target - p) * FOLLOW[k]; });
  rows.forEach((r, ri) => {
    r.cards.forEach((c, k) => {
      const d = ri - pos[k];
      if (Math.abs(d) > 1.5) { c.style.visibility = 'hidden'; return; }
      c.style.visibility = '';
      const lag = Math.min(Math.abs(target - pos[k]) * 0.35, 0.18);
      const s = 1 - Math.min(Math.abs(d), 1) * (1 - NEIGHBOUR);
      c.style.transform = `translateY(${d * L.rowGap}px) scale(${s * (1 - lag * 0.4)}, ${s * (1 + lag)})`;
      c.style.opacity = String(1 - Math.min(Math.abs(d), 1) * 0.45);
    });
  });
  setActive(Math.max(0, Math.min(N - 1, Math.round(target))));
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
