// Mockup v3: marks the highest-CTR cycle thirteen ways on top of the live results-stage.js.
// Switch with the bar at the bottom, keys 1-9 (0 = the tenth) or ?v=N; pressing the current one plays it again.
const PICKS = ['Circled', 'In colour', 'Label', 'Big number', 'Wider', 'Step forward', 'Level', 'Print', 'Line', 'Podium', 'Clicks', 'Growing', 'Skyline'];
document.querySelectorAll('.mk-cycle.is-best').forEach((card) => {
  card.querySelector('.mk-ctr').insertAdjacentHTML('beforeend',
    '<svg class="mk-ring" viewBox="0 0 275 154" aria-hidden="true"><path pathLength="1" d="M196 17C142 3 70 8 32 37C-2 64 1 108 48 131C104 157 203 153 246 117C283 85 267 37 206 18C176 9 137 7 104 14"/></svg>');
  card.querySelector('.mk-cycle__over .mono').innerHTML = '<span class="mk-was">Link CTR</span><span class="mk-highest">Highest</span>';
});

// Level: each number's height is its CTR as a share of the project's highest, measured from 0
// (read from #results, since the stage's own numbers are still counting)
const projects = document.querySelectorAll('#results .lf-project');
document.querySelectorAll('.mk-row').forEach((row, i) => {
  const ctrs = [...projects[i].querySelectorAll('.lf-cycle__num')].map((el) => parseFloat(el.textContent));
  [...row.children].forEach((card, k) => {
    card.style.setProperty('--level', ctrs[k] / Math.max(...ctrs));
    // Line and Podium: the number moves off the photo into a graph. The line's scale is 1.2% to 2.4% for every project
    const y = (v) => (v - 1.2) / 1.2;
    card.style.setProperty('--y', y(ctrs[k]));
    const g = document.createElement('div');
    g.className = 'mk-g';
    const [a, b] = [100 - y(ctrs[k - 1]) * 100, 100 - y(ctrs[k]) * 100];
    g.innerHTML = `${k ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${a}C50 ${a} 50 ${b} 100 ${b}"/></svg>` : ''}<i></i><p class="mk-g__label mono">Link CTR</p><p class="mk-g__num"><b></b></p>`;
    const num = card.querySelector('.mk-cycle__num');
    const diff = card.querySelector('.mk-diff');
    if (diff) g.querySelector('.mk-g__num').insertAdjacentHTML('beforeend', `<span>${diff.textContent}</span>`);
    const copy = () => { g.querySelector('b').textContent = num.textContent; }; // counts along with the stage's own number
    copy();
    new MutationObserver(copy).observe(num, { childList: true });
    // Clicks: 1.6% = 16 clicks in 1,000 views, one dot each; hollow dots are the ones lost since the cycle before
    const n = Math.round(ctrs[k] * 10);
    const lost = k ? Math.max(0, Math.round(ctrs[k - 1] * 10) - n) : 0;
    g.insertAdjacentHTML('beforeend', `<div class="mk-g__dots">${'<em></em>'.repeat(n)}${'<em class="is-lost"></em>'.repeat(lost)}</div><p class="mk-g__per mono">${n} in 1,000<span> click</span></p>`);
    g.querySelectorAll('em').forEach((dot, d) => dot.style.setProperty('--d', d));
    // Skyline: the photo's top edge follows the CTR, meeting its neighbours halfway
    const half = (j) => (ctrs[j] === undefined ? y(ctrs[k]) : (y(ctrs[j]) + y(ctrs[k])) / 2);
    card.style.setProperty('--yl', half(k - 1));
    card.style.setProperty('--yr', half(k + 1));
    g.insertAdjacentHTML('beforeend', `<svg class="mk-g__sky" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${100 - half(k - 1) * 100}L50 ${b}L100 ${100 - half(k + 1) * 100}"/></svg>`);
    card.prepend(g);
  });
});

const bar = document.createElement('div');
bar.className = 'mk-takes mono';
bar.innerHTML = PICKS.map((name, i) => `<button type="button" data-n="${i + 1}"><b>${i + 1}</b><span>${name}</span></button>`).join('');
document.body.append(bar);

function pick(n) {
  delete document.body.dataset.pick;
  delete document.body.dataset.graph;
  void document.body.offsetWidth; // restart the mark's animation
  document.body.dataset.pick = n;
  if (n >= 9 && n <= 12) document.body.dataset.graph = ''; // photos make room for a graph beside them
  bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === String(n)));
  history.replaceState(null, '', `${location.pathname}?v=${n}`);
}
bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.n); });
addEventListener('keydown', (e) => { const n = e.key === '0' ? 10 : +e.key; if (PICKS[n - 1]) pick(n); });
pick(Math.min(Math.max(parseInt(new URLSearchParams(location.search).get('v'), 10) || 1, 1), PICKS.length));
