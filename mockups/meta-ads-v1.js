// Mockup: Meta Ads results, one brand per screen with its three cycles side by side.
// Page scroll moves between brands. Each card of a row trails the scroll at its own speed (left first),
// so a moving row bends and stretches, then settles and snaps. Values are the live page's [ ] placeholders.
const PROJECTS = [
  { name: 'Necklace', avg: 1.3, cycles: [['p1-cycle-01', 1.4], ['p1-cycle-02', 2.1], ['p1-cycle-03', 1.9]] },
  { name: 'Rings',    avg: 1.3, cycles: [['p2-cycle-01', 1.4], ['p2-cycle-02', 2.1], ['p2-cycle-03', 1.9, 'video']] },
  { name: 'Slippers', avg: 1.3, cycles: [['p3-cycle-01', 1.4], ['p3-cycle-02', 2.1], ['p3-cycle-03', 1.9, 'video']] },
];
const ANGLES = ['[hands-on product close-ups]', '[everyday street moments]', '[street moments, new styling]'];
const WEEKS = ['Wk 1–2', 'Wk 3–4', 'Wk 5–6'];
const N = PROJECTS.length;
const MAXCTR = Math.max(...PROJECTS.flatMap((p) => p.cycles.map((c) => c[1]))) * 1.1;
const FOLLOW = [0.16, 0.12, 0.085]; // how fast each card of a row catches up: left first, right last
const pad = (n) => String(n).padStart(2, '0');

const stack = document.querySelector('.mk-stack');
const vtitle = document.querySelector('.mk-vtitle');
const rail = document.querySelector('.mk-rail');
const projEl = document.querySelector('.mk-foot__proj');
const avgEl = document.querySelector('.mk-foot__avg');
const countEl = document.querySelector('.mk-foot__count');

// Rows: one per brand, three cycle cards each
const rows = PROJECTS.map((p, pi) => {
  const row = document.createElement('div');
  row.className = 'mk-row';
  const best = p.cycles.reduce((b, c, k) => (c[1] > p.cycles[b][1] ? k : b), 0);
  row.innerHTML = p.cycles.map(([file, ctr, kind], ci) => `
    <figure class="mk-cycle${ci === best ? ' is-best' : ''}">
      <div class="mk-cycle__media">
        ${kind === 'video'
          ? `<video src="/images/results/${file}.mp4" muted loop playsinline preload="metadata" aria-label="${p.name}, cycle ${ci + 1} video ad"></video>`
          : `<img src="/images/results/${file}-600.webp" alt="${p.name}, cycle ${ci + 1} ad creative" ${pi ? 'loading="lazy"' : ''}>`}
        <div class="mk-cycle__over"><p class="mono">Link CTR</p><p class="mk-cycle__num" data-v="${ctr}">[0.0%]</p></div>
      </div>
      <figcaption>
        <p class="mk-cycle__meta mono"><span>Cycle ${pad(ci + 1)}&nbsp;· ${WEEKS[ci]}</span><b>${ci === best ? 'Highest' : `${ctr - p.avg >= 0 ? '+' : '−'}${Math.abs(ctr - p.avg).toFixed(1)}%p`}</b></p>
        <p class="mk-cycle__angle">Angle: ${ANGLES[ci]}</p>
      </figcaption>
    </figure>`).join('');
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

// One screen of scrolling per brand
const spacer = document.querySelector('.mk-spacer');
const size = () => { spacer.style.height = `${N * innerHeight}px`; };
size();
addEventListener('resize', size);
const go = (i) => scrollTo({ top: i * innerHeight, behavior: 'smooth' });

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
  countEl.textContent = `${pad(i + 1)} / ${pad(N)}`;
  groups.forEach((g, k) => g.classList.toggle('is-on', k === i));
  rows.forEach((r, k) => r.row.querySelectorAll('video').forEach((v) => (k === i ? v.play().catch(() => {}) : v.pause())));
  countRow(rows[i]);
}

// The sticky part: every card keeps its own lagging position; the gap between where it is and
// where it should be stretches it along the scroll and squeezes it across
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pos = [0, 1, 2].map(() => scrollY / innerHeight);
function frame() {
  const target = scrollY / innerHeight;
  const rowGap = Math.max(rows[0].row.offsetHeight + innerHeight * 0.12, innerHeight * 0.62); // on phones the next brand stays below the footer
  pos.forEach((p, k) => { pos[k] = reduce ? target : p + (target - p) * FOLLOW[k]; });
  rows.forEach((r, ri) => {
    r.cards.forEach((c, k) => {
      const d = ri - pos[k];
      if (Math.abs(d) > 1.6) { c.style.visibility = 'hidden'; return; }
      c.style.visibility = '';
      const lag = Math.min(Math.abs(target - pos[k]) * 0.35, 0.18);
      const s = 1 - Math.min(Math.abs(d), 1) * 0.12;
      c.style.transform = `translateY(${d * rowGap}px) scale(${s * (1 - lag * 0.4)}, ${s * (1 + lag)})`;
      c.style.opacity = String(1 - Math.min(Math.abs(d), 1) * 0.5);
    });
  });
  setActive(Math.max(0, Math.min(N - 1, Math.round(target))));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Settle on the nearest brand when scrolling stops
let snapT;
addEventListener('scroll', () => {
  clearTimeout(snapT);
  snapT = setTimeout(() => {
    const i = Math.round(scrollY / innerHeight);
    if (Math.abs(scrollY - i * innerHeight) > 2) go(i);
  }, 140);
}, { passive: true });

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(Math.min(N - 1, active + 1)); }
  if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(Math.max(0, active - 1)); }
});
