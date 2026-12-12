// Mockup v3: marks the highest-CTR cycle eight ways on top of the live results-stage.js.
// Switch with the bar at the bottom, keys 1-8 or ?v=N; pressing the current one plays it again.
const PICKS = ['Circled', 'In colour', 'Label', 'Big number', 'Wider', 'Step forward', 'Level', 'Print'];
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
  [...row.children].forEach((card, k) => card.style.setProperty('--level', ctrs[k] / Math.max(...ctrs)));
});

const bar = document.createElement('div');
bar.className = 'mk-takes mono';
bar.innerHTML = PICKS.map((name, i) => `<button type="button" data-n="${i + 1}"><b>${i + 1}</b><span>${name}</span></button>`).join('');
document.body.append(bar);

function pick(n) {
  delete document.body.dataset.pick;
  void document.body.offsetWidth; // restart the mark's animation
  document.body.dataset.pick = n;
  bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === String(n)));
  history.replaceState(null, '', `${location.pathname}?v=${n}`);
}
bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.n); });
addEventListener('keydown', (e) => { if (PICKS[e.key - 1]) pick(+e.key); });
pick(Math.min(Math.max(parseInt(new URLSearchParams(location.search).get('v'), 10) || 1, 1), PICKS.length));
