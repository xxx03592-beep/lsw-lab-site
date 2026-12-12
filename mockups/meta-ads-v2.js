// MOCKUP v2: results-stage.js where each cycle hands its CTR to the next (count from the previous value,
// the change beside it, an arrow from number to number). Differences are marked v2.
// Meta Ads page: the Results section as a pinned stage, one client project per screen with its
// three cycles side by side (designed in mockups/meta-ads-v1). The HTML in #results stays the source:
// this script reads it (media, CTR, highest cycle, account average) and builds the stage from it,
// while #results itself stays in the page, visually hidden, for search engines and screen readers.
// One wheel tick, swipe or arrow key moves one project. Each card follows on its own spring (left first),
// so a moving row stretches a little, overshoots and settles. The projects above and below show a sliver.
(() => {
const section = document.getElementById('results');
const projects = [...section.querySelectorAll('.lf-project')];
const N = projects.length;
if (!N) return;

const reduce = window.LF_MOTION_OFF === true; // the menu's Motion off button (motion.js)
const FOLLOW = [0.25, 0.22, 0.19]; // spring pull per card: left first, right last
const DAMP = 0.55;                  // < 1 lets each card overshoot a little and spring back
const PEEK = 25;                    // px of the project above / below left in view
const SET_GAP = 96;                 // space between one project's cards and the next one's
const NEIGHBOUR = 0.88;             // scale of the projects above and below
// v2: four takes on the same idea, switched with the bar at the bottom or keys 1-4 (?v=2 opens the second)
const TAKES = ['Line', 'Height = CTR', 'One strip', 'Stacked'];
let take = Math.min(Math.max(parseInt(new URLSearchParams(location.search).get('v'), 10) || 1, 1), TAKES.length);
document.body.dataset.take = take;
const OVERLAP = 0.2; // Stacked: share of a card the next one covers
const pad = (n) => String(n).padStart(2, '0');
const num = (text) => parseFloat(String(text).replace(/[^0-9.]/g, '')) || 0;

// Read the markup
const data = projects.map((p) => {
  const avgText = p.querySelector('.lf-results__foot strong')?.textContent || '';
  return {
    // the account average, unless it is still a [ ] placeholder (then no "vs avg" line: it would be made up)
    avg: avgText.includes('[') ? null : num(avgText),
    // brand = first item of the project's meta line ("YAR · [Category] · …"); "[Brand]" until it is filled in
    brand: (p.querySelector('.lf-results__meta .lf-label')?.textContent.split('·')[0] || '').trim() || '[Brand]',
    logo: p.dataset.logo, // square profile picture, white background
    cycles: [...p.querySelectorAll('.lf-cycle')].map((c) => ({
      media: c.querySelector('picture, video'),
      ctr: c.querySelector('.lf-cycle__num')?.textContent.trim() || '',
      best: c.classList.contains('lf-cycle--top'),
    })),
  };
});

// The originals are hidden while the stage runs: stop their videos from playing out of sight
section.querySelectorAll('video').forEach((v) => { v.removeAttribute('autoplay'); v.preload = 'none'; v.pause(); });
document.body.classList.add('mk');

const stage = document.createElement('div');
stage.className = 'mk-stage';
stage.setAttribute('aria-hidden', 'true'); // a visual copy of #results, which screen readers read instead
stage.innerHTML = `
  <p class="mk-vtitle"><span class="mk-sp__avatar">${data.map((p) => (p.logo ? `<img src="${p.logo}" alt="" width="288" height="288">` : '<img alt="">')).join('')}</span><span class="mk-sp__text"><span class="mk-sp__handle"></span><span class="mk-sp__tag">Sponsored</span></span></p>
  <div class="mk-stack"></div>
  <div class="mk-foot mono"><span class="mk-foot__proj"></span></div>
  <div class="mk-progress mono"><span class="mk-foot__count">01</span><span class="mk-bar"><i></i></span><span class="mk-total">${pad(N)}</span></div>
  <div class="mk-lens mk-lens--top"></div>
  <div class="mk-lens mk-lens--bottom"></div>
  <svg class="mk-defs" width="0" height="0" focusable="false">
    <filter id="mk-chroma" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feOffset in="r" dy="-2" result="r2"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
      <feOffset in="b" dy="2" result="b2"/>
      <feComposite in="r2" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/>
      <feComposite in="rg" in2="b2" operator="arithmetic" k2="1" k3="1" result="rgb"/>
      <feGaussianBlur in="rgb" stdDeviation="0.75"/>
    </filter>
  </svg>`;
const spacer = document.createElement('div');
spacer.className = 'mk-spacer';
document.body.append(stage, spacer);

const header = document.querySelector('.header');
const stack = stage.querySelector('.mk-stack');
const handleEl = stage.querySelector('.mk-sp__handle');
const logoEls = stage.querySelectorAll('.mk-sp__avatar img');
const projEl = stage.querySelector('.mk-foot__proj');
const footEl = stage.querySelector('.mk-foot');
const countEl = stage.querySelector('.mk-foot__count');
const fillEl = stage.querySelector('.mk-bar i');

// Rows: one per project, three cycle cards each; everything about a cycle sits on its photo
const rows = data.map((p, pi) => {
  const row = document.createElement('div');
  row.className = 'mk-row';
  const peak = Math.max(...p.cycles.map((c) => num(c.ctr)));
  p.cycles.forEach((c, ci) => {
    const fig = document.createElement('figure');
    fig.className = `mk-cycle${c.best ? ' is-best' : ''}`;
    fig.style.setProperty('--r', num(c.ctr) / peak); // height, as a share of the project's best CTR
    fig.style.setProperty('--from', ci ? Math.min(num(p.cycles[ci - 1].ctr) / num(c.ctr), 1) : 0); // where the rise starts
    // v2: change from the cycle before
    const diff = ci ? num(c.ctr) - num(p.cycles[ci - 1].ctr) : 0;
    const d = p.avg === null ? null : num(c.ctr) - p.avg;
    fig.innerHTML = `
      <div class="mk-cycle__media">
        <i class="mk-seg"></i>
        <div class="mk-cycle__top mono"><span>Cycle ${pad(ci + 1)}</span>${c.best ? '<b>Highest</b>' : ''}</div>
        <div class="mk-cycle__over">
          <p class="mono">Link CTR</p>
          <div class="mk-ctr">
            <p class="mk-cycle__num">${c.ctr}</p>
            ${ci ? `<span class="mk-diff">${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)}</span>` : ''}
            ${ci < p.cycles.length - 1 ? '<i class="mk-out"></i>' : ''}
          </div>
          ${d === null ? '' : `<p class="mono mk-cycle__vs">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%p vs avg</p>`}
        </div>
      </div>${ci ? '<i class="mk-in"></i>' : ''}`;
    if (c.media) {
      const m = c.media.cloneNode(true);
      if (m.tagName === 'VIDEO') { m.removeAttribute('autoplay'); m.muted = true; m.preload = pi ? 'none' : 'metadata'; }
      else if (!pi) m.querySelector('img')?.removeAttribute('loading'); // first screen loads at once
      fig.firstElementChild.prepend(m);
    }
    row.append(fig);
  });
  stack.append(row);
  return { row, cards: [...row.children], nums: [...row.querySelectorAll('.mk-cycle__num')], counted: false, texts: p.cycles.map((c) => c.ctr) };
});

// Layout: the cards fill the space under the header, less the slivers and set gaps,
// unless the width runs out first (three cards plus side gutters)
let L = { h: 0, rowGap: 0, maxLag: 0 };
function layout() {
  const root = document.body.style;
  const vw = document.documentElement.clientWidth; // without the scrollbar, like the stage
  const phone = vw <= 760;
  const over = take === 4 ? OVERLAP : 0;
  let gap = take >= 3 ? 0 : phone ? 8 : 24;
  const top = header.offsetHeight;
  const avail = innerHeight - top;
  const gutter = phone ? 16 : 112; // room for the vertical sponsor line (kept on the right too, so the row stays centred)
  const wByH = (avail - 2 * (PEEK + SET_GAP)) * 9 / 16 * 1.2;
  const wByW = (vw - 2 * gutter - 2 * gap) / (3 - 2 * over);
  // never so tall that a project touches the next one at rest (24px between sets at least)
  const wByGap = (avail - 2 * PEEK - 48) * 9 / 16;
  let w = Math.floor(Math.min(wByH, wByW, wByGap));
  let h = w * 16 / 9;
  if (take === 3) { // One strip: 20% larger, each side as far as the screen allows (the photo crops a little when one side runs out first), then 5% back
    w = Math.floor(Math.min(w * 1.2, (vw - 2 * (phone ? 8 : 88)) / 3) * 0.95);
    h = Math.floor(Math.min(h * 1.2, avail - 2 * PEEK - 48) * 0.95);
  }
  gap -= Math.round(w * over);
  // the neighbour (scaled) has its near edge exactly PEEK px inside the screen
  L = { h, rowGap: avail / 2 + (NEIGHBOUR * h) / 2 - PEEK };
  // cards of one column move together, so cap the stretch to the space between them, less 8px
  L.maxLag = Math.max(0, (L.rowGap - (h * (1 + NEIGHBOUR)) / 2 - 8) / h);
  const mid = top + avail / 2;
  const rowW = 3 * w + 2 * gap;
  root.setProperty('--card-w', `${w}px`);
  root.setProperty('--card-h', `${h}px`);
  root.setProperty('--gap', `${gap}px`);
  root.setProperty('--top', `${top}px`);
  root.setProperty('--peek', `${PEEK}px`);
  root.setProperty('--row-top', `${mid - h / 2}px`);
  root.setProperty('--row-bottom', `${mid + h / 2}px`);
  root.setProperty('--row-left', `${(vw - rowW) / 2}px`);
  root.setProperty('--row-w', `${rowW}px`);
  rows.forEach((r) => { r.row.style.top = `${mid}px`; });
  spacer.style.height = `${N * innerHeight}px`;
}
layout();
addEventListener('resize', layout);

// Jump straight there: the cards trailing behind is the motion, a smooth scroll would hide it
const go = (i) => scrollTo({ top: Math.max(0, Math.min(N - 1, i)) * innerHeight, behavior: 'instant' });

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*';
const runs = new Map();
function scramble(el, text, ms) {
  if (reduce) { el.textContent = text; return; }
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

// v2: the first time a project comes to rest its cycles play in order: the first CTR counts up from 0, an arrow runs
// to the next card, and that CTR counts on from the value before it
function countRow(r) {
  if (r.counted) return;
  r.counted = true;
  if (reduce) { r.cards.forEach((c) => c.classList.add('is-in', 'is-on', 'is-out')); return; }
  const [COUNT, ARROW] = take === 3 ? [300, 130] : [450, 280]; // ms: one count, one arrow (matches meta-ads-v2.css); One strip runs faster
  const run = r.run = {}; // a replay replaces this, which stops the run before it
  const later = (fn, ms) => setTimeout(() => { if (r.run === run) fn(); }, ms);
  r.cards.forEach((card, k) => {
    const start = k * (COUNT + ARROW);
    later(() => { r.cards[k - 1]?.classList.add('is-out'); card.classList.add('is-in'); }, Math.max(0, start - ARROW));
    later(() => {
      card.classList.add('is-on');
      const from = k ? num(r.texts[k - 1]) : 0;
      const to = num(r.texts[k]);
      const t0 = performance.now();
      const step = (now) => {
        if (r.run !== run) return;
        const p = Math.min(Math.max((now - t0) / COUNT, 0), 1);
        r.nums[k].textContent = r.texts[k].replace(/[0-9.]+/, (from + (to - from) * (1 - Math.pow(1 - p, 3))).toFixed(1));
        if (p < 1) requestAnimationFrame(step);
      };
      step(t0);
    }, start);
  });
}

// Back to the start, without animating the way back, then play the project on screen
function replay() {
  stage.classList.add('is-reset');
  rows.forEach((r) => { r.run = null; r.counted = false; r.cards.forEach((c) => c.classList.remove('is-in', 'is-on', 'is-out')); });
  layout();
  void stage.offsetWidth;
  stage.classList.remove('is-reset');
  kick();
}

const bar = document.createElement('div');
bar.className = 'mk-takes mono';
bar.innerHTML = TAKES.map((t, i) => `<button type="button" data-n="${i + 1}"><b>${i + 1}</b><span>${t}</span></button>`).join('') + '<button type="button" data-n="0">Replay</button>';
document.body.append(bar);
function pick(n) {
  if (n) take = n;
  document.body.dataset.take = take;
  bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === take));
  history.replaceState(null, '', `${location.pathname}?v=${take}`);
  replay();
}
bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.n); });
addEventListener('keydown', (e) => { if (+e.key >= 1 && +e.key <= TAKES.length) pick(+e.key); });

let active = -1;
function setActive(i) {
  if (i === active) return;
  active = i;
  logoEls.forEach((el, k) => el.classList.toggle('is-shown', k === i));
  scramble(handleEl, `@${data[i].brand}`, 300);
  projEl.innerHTML = `Client project ${pad(i + 1)}&nbsp;· <b class="mk-foot__brand"></b>`;
  projEl.lastChild.textContent = data[i].brand;
  countEl.textContent = pad(i + 1);
  fillEl.style.width = `${((i + 1) / N) * 100}%`;
  rows.forEach((r, k) => r.row.querySelectorAll('video').forEach((v) => {
    if (k === i) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }));
}

const pos = [0, 1, 2].map(() => scrollY / innerHeight);
const vel = [0, 0, 0];
const last = new WeakMap(); // what each card was last given, so unchanged styles are not written again
let running = false;
function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }

function apply(c, tf, op, hidden, text, lens) {
  const p = last.get(c) || {};
  if (p.hidden !== hidden) c.style.visibility = hidden ? 'hidden' : '';
  if (!hidden) {
    if (p.tf !== tf) c.style.transform = tf;
    if (p.op !== op) c.style.opacity = op;
    if (p.text !== text) c.style.setProperty('--text', text); // labels fade out on the neighbours
    if (p.lens !== lens) c.classList.toggle('is-lens', lens);
  }
  last.set(c, hidden ? { ...p, hidden } : { tf, op, hidden, text, lens });
}

function frame() {
  const target = scrollY / innerHeight;
  pos.forEach((p, k) => {
    if (reduce) { pos[k] = target; vel[k] = 0; return; }
    vel[k] = (vel[k] + (target - p) * FOLLOW[k]) * DAMP;
    pos[k] = p + vel[k];
  });
  // close enough to rest: snap to the exact place and make this the last frame drawn
  const settled = pos.every((p, k) => Math.abs(target - p) < 0.0005 && Math.abs(vel[k]) < 0.0005);
  if (settled) pos.forEach((_, k) => { pos[k] = target; vel[k] = 0; });

  rows.forEach((r, ri) => {
    r.cards.forEach((c, k) => {
      const d = ri - pos[k];
      if (Math.abs(d) > 1.5) { apply(c, '', '', true, '', false); return; }
      const lag = Math.min(Math.abs(target - pos[k]) * 0.12, 0.06, L.maxLag); // stretch: at most 6% taller, never into the next card
      const s = 1 - Math.min(Math.abs(d), 1) * (1 - NEIGHBOUR);
      const tf = `translateY(${(d * L.rowGap).toFixed(2)}px) scale(${(s * (1 - lag * 0.4)).toFixed(4)}, ${(s * (1 + lag)).toFixed(4)})`;
      const op = (1 - Math.min(Math.abs(d), 1) * 0.45).toFixed(3);
      const text = Math.max(0, 1 - Math.abs(d) * 2).toFixed(2);
      apply(c, tf, op, false, text, Math.abs(d) > 0.5);
    });
  });
  setActive(Math.max(0, Math.min(N - 1, Math.round(target))));
  stage.classList.toggle('is-still', settled); // v2: arrows between cards only while the cards line up
  footEl.classList.toggle('is-shown', settled); // project line only once every card has stopped

  if (settled) { running = false; countRow(rows[active]); return; }
  requestAnimationFrame(frame);
}
pick(take);
// any scroll (wheel, touch and keys all scroll) or resize wakes the loop again
addEventListener('scroll', kick, { passive: true });
addEventListener('resize', kick);

// One gesture = one project. A short lock swallows the rest of a trackpad flick so it does not skip two
let lockUntil = 0;
const menuOpen = () => document.body.classList.contains('nav-open');
const page = (dir) => {
  const now = performance.now();
  if (now < lockUntil) return;
  lockUntil = now + 700;
  go(Math.round(scrollY / innerHeight) + dir);
};
addEventListener('wheel', (e) => {
  if (menuOpen()) return;
  e.preventDefault();
  if (Math.abs(e.deltaY) < 2) return;
  page(Math.sign(e.deltaY));
}, { passive: false });

let touchY = null;
addEventListener('touchstart', (e) => { touchY = menuOpen() ? null : e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (touchY !== null) e.preventDefault(); }, { passive: false });
addEventListener('touchend', (e) => {
  if (touchY === null) return;
  const dy = touchY - e.changedTouches[0].clientY;
  touchY = null;
  if (Math.abs(dy) > 24) page(Math.sign(dy));
});

addEventListener('keydown', (e) => {
  if (menuOpen() || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); page(1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); page(-1); }
});

// Scrollbar drags still land on a project
let snapT;
addEventListener('scroll', () => {
  clearTimeout(snapT);
  snapT = setTimeout(() => {
    const i = Math.round(scrollY / innerHeight);
    if (Math.abs(scrollY - i * innerHeight) > 2) go(i);
  }, 160);
}, { passive: true });
})();
