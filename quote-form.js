// Quote section at the bottom of the home page (#quote): the form, the Seoul clock and the lookbook strip.
// The form: Submit posts it to /api/quote (worker.js),
// which emails it to the studio with reply-to set to the visitor.
(() => {
const TO = 'hello@leeframes.com';
const form = document.getElementById('q-form');
if (!form) return;

// Required: Interested in, Budget, Website or social, Email (marked data-required in index.html).
// The Submit button stays disabled until all four are in.
const submit = form.querySelector('.q-submit');
const sent = document.getElementById('q-sent');
const required = [...form.querySelectorAll('[data-required]')];
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
// A chip group (fieldset) counts once anything in it is chosen; the budget counts once the
// slider has been touched (its hidden field is empty until then)
const isFilled = (el) => {
  if (el.tagName === 'FIELDSET') return !!el.querySelector('input:checked');
  return el.name === 'email' ? emailOk(el.value.trim()) : el.value.trim() !== '';
};
let sending = false;

function check() {
  const missing = required.filter((el) => !isFilled(el));
  submit.classList.toggle('is-ready', missing.length === 0);
  submit.disabled = sending || missing.length > 0;
  return missing;
}

// Budget slider: 6 evenly spaced stops (position 0–5): under $500, then $1k to $3k in $500 steps.
// The label is what the visitor sees, the value is what the form sends. The first touch (drag,
// click, or a key) picks a value
const BUDGET_STOPS = [
  { label: '<$500', value: 'under-500', spoken: 'under 500 dollars' },
  { label: '$1k', value: '1000', spoken: '1,000 dollars' },
  { label: '$1.5k', value: '1500', spoken: '1,500 dollars' },
  { label: '$2k', value: '2000', spoken: '2,000 dollars' },
  { label: '$2.5k', value: '2500', spoken: '2,500 dollars' },
  { label: '$3k', value: '3000', spoken: '3,000 dollars' },
];
const budget = document.getElementById('q-budget');
const range = document.getElementById('q-budget-range');
const budgetField = document.getElementById('q-budget-field');
const budgetTicks = [...budget.querySelectorAll('.q-ticks span')];
function showBudget(touched) {
  const i = Number(range.value);
  const stop = BUDGET_STOPS[i];
  range.style.setProperty('--fill', touched ? (i / (BUDGET_STOPS.length - 1)) * 100 + '%' : '0%');
  budget.classList.toggle('is-untouched', !touched);
  range.setAttribute('aria-valuetext', touched ? stop.spoken : 'Not chosen yet');
  budgetField.value = touched ? stop.value : '';
  budgetTicks.forEach((t, j) => t.classList.toggle('is-on', touched && j === i));
}
const touchBudget = () => { showBudget(true); check(); };
range.addEventListener('input', touchBudget);
range.addEventListener('pointerdown', touchBudget); // choosing the first stop needs no movement
range.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') setTimeout(touchBudget); });
form.addEventListener('reset', () => setTimeout(() => { showBudget(false); check(); }));
showBudget(false);

form.addEventListener('input', check);
form.addEventListener('change', check);
check();

// Bot check: when the form was opened (the server ignores sends faster than a person)
const opened = document.getElementById('q-t');
opened.value = Date.now();

function say(text, link) {
  sent.replaceChildren(text);
  if (link) sent.append(' ', Object.assign(document.createElement('a'), { href: `mailto:${TO}`, textContent: TO }), '.');
  sent.hidden = false;
  sent.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sending || check().length) return;
  const data = new FormData(form);
  sending = true;
  check();
  submit.classList.add('is-sending');
  submit.textContent = 'Sending…';
  sent.hidden = true;
  let res = null, out = null;
  try {
    res = await fetch('/api/quote', { method: 'POST', body: data });
    out = await res.json();
  } catch (err) { /* offline, or no function on this host */ }
  sending = false;
  submit.classList.remove('is-sending');
  submit.textContent = 'Submit';
  check();
  if (out && out.ok) {
    form.reset();
    opened.value = Date.now();
    check();
    const done = document.getElementById('q-done');
    if (done && typeof done.showModal === 'function') done.showModal();
    else say("Got it, thank you! Your request is in. We'll get back to you within 24 hours.");
    return;
  }
  if (res && res.status === 400 && out) {
    const why = {
      missing: 'Please fill in: ' + (out.fields || []).join(', ') + '.',
      bad_email: 'That email address does not look right.',
      too_long: `${out.field} is too long.`,
    }[out.error];
    if (why) { say(why); return; }
  }
  // Sending failed or isn't set up: keep the answers in the form and offer the address
  say('Sorry, your request could not be sent just now. Please try again in a minute, or write to', true);
});

// Success pop-up: a click on the dimmed area outside it closes it too
const doneBox = document.getElementById('q-done');
if (doneBox) doneBox.addEventListener('click', (e) => {
  const r = doneBox.getBoundingClientRect(); // the box's own padding is the dialog too, so test the position
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) doneBox.close();
});
// Analog Seoul clock beside the photo strip (the footer's digital clock is script.js)
const clockTicks = document.querySelector('.q-clock-ticks');
if (clockTicks) {
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, r1 = i % 3 ? 41 : 37;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', 50 + Math.sin(a) * r1);
    line.setAttribute('y1', 50 - Math.cos(a) * r1);
    line.setAttribute('x2', 50 + Math.sin(a) * 44);
    line.setAttribute('y2', 50 - Math.cos(a) * 44);
    clockTicks.append(line);
  }
  const hands = ['h', 'm', 's'].map((k) => document.getElementById('q-hand-' + k));
  const tick = () => {
    const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour12: false }).split(':').map(Number);
    const deg = [((h % 12) + m / 60) * 30, (m + s / 60) * 6, s * 6];
    hands.forEach((el, i) => { el.style.transform = `rotate(${deg[i]}deg)`; });
  };
  tick();
  setInterval(tick, 1000);
}

// Strip of lookbook covers (twice, so the loop is seamless); each opens the Lookbook page.
// It drifts left on its own; grab it (mouse or finger) to pull it either way, and a fling
// keeps it gliding for a moment. A drag never counts as a click on a photo.
const track = document.getElementById('q-photos');
if (track && typeof LOOKBOOK_SETS !== 'undefined') { // a top-level const in site-data.js, not a window property
  const coverSrc = (src) => (typeof imgFit === 'function' ? imgFit(src, 600) : src); // 600px WebP copy: plenty for a card at most 315px tall (image-data.js)
  const make = (set, copy) => {
    const a = Object.assign(document.createElement('a'), { href: 'lookbook.html', draggable: false });
    a.setAttribute('aria-label', `${set.brand}: ${set.title}`);
    if (copy) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); }
    a.append(Object.assign(document.createElement('img'), { src: coverSrc(set.cover), alt: '', loading: 'lazy', decoding: 'async', draggable: false }));
    return a;
  };
  track.append(...LOOKBOOK_SETS.map((s) => make(s, false)), ...LOOKBOOK_SETS.map((s) => make(s, true)));

  const strip = track.parentElement;
  const DRIFT = 30; // px/s
  let x = 0, vel = 0, dragging = false, hovering = false, startX = 0, startOff = 0, lastX = 0, lastT = 0, moved = 0;
  let last = performance.now();
  const wrap = () => { const half = track.scrollWidth / 2; if (half > 0) x = ((x % half) - half) % half; }; // keep x in (-half, 0]
  function step(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!dragging) {
      if (Math.abs(vel) > 5) { x += vel * dt; vel *= Math.exp(-4 * dt); } // glide after a fling
      else { vel = 0; if (!hovering) x -= DRIFT * dt; } // drifts even with reduced motion on (owner's choice, like the lookbook text effect)
    }
    wrap();
    track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);

  strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  strip.addEventListener('pointerleave', () => { hovering = false; });
  strip.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; vel = 0;
    startX = lastX = e.clientX; startOff = x; lastT = performance.now();
    strip.setPointerCapture(e.pointerId);
    strip.classList.add('is-dragging');
  });
  strip.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    vel = vel * 0.6 + (((e.clientX - lastX) * 1000) / Math.max(now - lastT, 1)) * 0.4;
    lastX = e.clientX; lastT = now;
    moved = Math.max(moved, Math.abs(e.clientX - startX));
    x = startOff + (e.clientX - startX);
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    strip.classList.remove('is-dragging');
    if (performance.now() - lastT > 80) vel = 0; // held still before letting go: no fling
  };
  strip.addEventListener('pointerup', end);
  strip.addEventListener('pointercancel', end);
  // After a drag, swallow the click that follows so the photo link doesn't open
  strip.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
}
})();
