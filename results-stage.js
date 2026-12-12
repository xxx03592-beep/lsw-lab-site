// Meta Ads page: the Results section as a pinned stage, one project (brand) per screen with its
// three cycles joined into one strip (designed in mockups/meta-ads-v1, then v2 take 3). The HTML in #results stays the source:
// this script reads it (media, CTR, highest cycle, account average) and builds the stage from it,
// while #results itself stays in the page, visually hidden, for search engines and screen readers.
// One wheel tick, swipe or arrow key moves one project. Each card follows on its own spring (left first),
// so a moving row stretches a little, overshoots and settles. The next project shows a sliver below; the one above fades out.
// Upright phones (body.mk-swipe): one cycle at a time, swiped sideways, with the next one showing at the right edge;
// no sliver of the next project below, the quote button is there instead.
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
const pad = (n) => String(n).padStart(2, '0');
const num = (text) => parseFloat(String(text).replace(/[^0-9.]/g, '')) || 0;

// Read the markup
const data = projects.map((p) => {
  const avgText = p.querySelector('.lf-results__foot strong')?.textContent || '';
  return {
    // the account average, when the page has one (otherwise no "vs avg" line: it would be made up)
    avg: avgText ? num(avgText) : null,
    brand: p.querySelector('.lf-chip').textContent.trim(),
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
  <div class="mk-progress mono"><span class="mk-foot__count">01</span><span class="mk-bar"><i></i></span><span class="mk-total">${pad(N)}</span></div>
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
const quote = document.querySelector('.ma-cta');
const stack = stage.querySelector('.mk-stack');
const handleEl = stage.querySelector('.mk-sp__handle');
const logoEls = stage.querySelectorAll('.mk-sp__avatar img');
const countEl = stage.querySelector('.mk-foot__count');
const fillEl = stage.querySelector('.mk-bar i');

// Rows: one per project, three cycle cards each; everything about a cycle sits on its photo
const rows = data.map((p, pi) => {
  const row = document.createElement('div');
  row.className = 'mk-row';
  p.cycles.forEach((c, ci) => {
    const diff = ci ? num(c.ctr) - num(p.cycles[ci - 1].ctr) : 0; // change from the cycle before
    const fig = document.createElement('figure');
    fig.className = `mk-cycle${c.best ? ' is-best' : ''}`;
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
          </div>
          ${d === null ? '' : `<p class="mono mk-cycle__vs">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%p vs avg</p>`}
        </div>
      </div>`;
    if (c.media) {
      const m = c.media.cloneNode(true);
      if (m.tagName === 'VIDEO') { m.removeAttribute('autoplay'); m.muted = true; m.preload = pi ? 'none' : 'metadata'; }
      else if (!pi) m.querySelector('img')?.removeAttribute('loading'); // first screen loads at once
      const img = m.querySelector('img');
      if (img) img.dataset.full = img.getAttribute('src').replace('.jpg', '.webp'); // full-size copy for the zoom view
      fig.firstElementChild.prepend(m);
    }
    row.append(fig);
  });
  stack.append(row);
  return { row, cards: [...row.children], nums: [...row.querySelectorAll('.mk-cycle__num')], texts: p.cycles.map((c) => c.ctr), played: [], x: 0 }; // x = the cycle in front on phones
});

// The Lookbook's glass lens (lens-shader.js) over the photos: while the projects move they are drawn in WebGL on a canvas under
// the cards, bent, split into colour fringes and bled into the page near the top and bottom edges, more the faster they go.
// At rest the lens draws back to the sliver of the next project and the project in front is the plain page element again
// (.is-flat), so it stays sharp and its video plays without WebGL. The canvas copies each photo's place from its card.
// Without three.js or WebGL, or with motion off, the CSS lens in meta-results.css is used.
const PHOTO_FRAG = `
uniform sampler2D uTex;
uniform float uHas;    // 0 until the picture has loaded
uniform vec2 uSize;
uniform vec2 uRadius;  // left, right corners, px (0 = that side is joined to the next photo)
uniform vec2 uFit;     // object-fit: cover
uniform float uSlide;  // 0 in front, 1 a project below, -1 above
uniform float uDark;
uniform vec2 uShade;   // the dark fade behind the CTR: its height (share of the photo), its strength
uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  vec2 b = uSize * 0.5;
  float r = p.x < 0.0 ? uRadius.x : uRadius.y;
  vec2 q = abs(p) - b + r;
  float d = r < 0.5 ? abs(p.y) - b.y : length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float edge = 1.0 - smoothstep(-1.0, 0.0, d);
  // like the Lookbook's cards, the picture is zoomed up to 1.2x away from the middle and slides against the scroll
  vec2 uv = (vUv - 0.5) * uFit / (1.0 + 0.2 * abs(uSlide)) + 0.5 - vec2(0.0, uSlide * 0.07 * uFit.y);
  vec3 c = mix(vec3(0.725, 0.702, 0.753), texture2D(uTex, uv).rgb, uHas) * (1.0 - uDark);
  c = mix(c, vec3(0.063, 0.071, 0.078), clamp(1.0 - vUv.y / uShade.x, 0.0, 1.0) * 0.82 * uShade.y);
  gl_FragColor = vec4(c, edge * uAlpha);
}`;
let energy = 0; // 0..1, how strong the lens is right now
let side = 0;   // phones, 0..1: the lens along the left and right edges, as in the Lookbook, over the cycles waiting beside the one in front
const gl = initGL();
function initGL() {
  if (reduce || !window.THREE || typeof LENS_FRAG === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'mk-canvas';
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true }); } catch (err) { return null; }
  const dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  stage.prepend(canvas);
  document.body.classList.add('mk-gl');
  // context lost (a phone short of memory): back to the plain cards
  canvas.addEventListener('webglcontextlost', () => { document.body.classList.remove('mk-gl'); canvas.remove(); });
  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
  const lens = new THREE.ShaderMaterial({
    vertexShader: LENS_VERT, fragmentShader: LENS_FRAG, depthTest: false,
    uniforms: {
      tScene: { value: target.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uEnergy: { value: 0 },
      uCalm: { value: 0.12 }, uBend: { value: 0 }, uRimMode: { value: 1 }, uBand: { value: 0 }, uClear: { value: new THREE.Vector2() },
      uBgL: { value: new THREE.Color() }, uBgC: { value: new THREE.Color() }, uBgR: { value: new THREE.Color() },
    },
  });
  const post = new THREE.Scene();
  post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens));
  const scene = new THREE.Scene();
  const plane = new THREE.PlaneGeometry(1, 1);
  const newTexture = (el) => {
    const t = new THREE.Texture(el);
    t.magFilter = THREE.LinearFilter;
    return t;
  };
  const photos = rows.flatMap((r, ri) => r.cards.map((card, k) => {
    const mesh = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: PHOTO_FRAG, transparent: true, depthTest: false,
      uniforms: {
        uTex: { value: null }, uHas: { value: 0 }, uSize: { value: new THREE.Vector2() }, uRadius: { value: new THREE.Vector2() },
        uFit: { value: new THREE.Vector2(1, 1) }, uSlide: { value: 0 }, uDark: { value: 0 }, uShade: { value: new THREE.Vector2(1, 0) }, uAlpha: { value: 1 },
      },
    }));
    mesh.renderOrder = card.classList.contains('is-best') ? 1 : 0;
    scene.add(mesh);
    const video = card.querySelector('video');
    const img = video ? Object.assign(new Image(), { src: video.poster }) : card.querySelector('img');
    const ph = { ri, k, card, mesh, box: card.firstElementChild, over: card.querySelector('.mk-cycle__over'), video, dark: 1, words: 1, still: null, film: null };
    const ready = () => { // also when srcset swaps in a larger copy
      ph.still?.dispose();
      ph.still = newTexture(img);
      ph.still.needsUpdate = true;
      renderer.initTexture(ph.still); // uploaded now, not in the middle of the first move
      kick();
    };
    if (img) { img.addEventListener('load', ready); if (img.complete && img.naturalWidth) queueMicrotask(ready); }
    if (video) { ph.film = newTexture(video); ph.film.minFilter = THREE.LinearFilter; ph.film.generateMipmaps = false; }
    return ph;
  }));
  return { renderer, target, lens, post, scene, photos, dpr, camera: new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), w: 0, h: 0 };
}
function sizeGL() {
  if (!gl) return;
  const w = gl.w = stage.clientWidth, h = gl.h = stage.clientHeight;
  gl.renderer.setSize(w, h, false);
  gl.target.setSize(Math.round(w * gl.dpr), Math.round(h * gl.dpr));
  gl.lens.uniforms.uRes.value.set(w, h);
  const css = getComputedStyle(document.documentElement);
  [['uBgL', '--bg-l'], ['uBgC', '--bg-base'], ['uBgR', '--bg-r']].forEach(([u, v]) => gl.lens.uniforms[u].value.setStyle(css.getPropertyValue(v).trim()));
  Object.assign(gl.camera, { right: w, top: h });
  gl.camera.updateProjectionMatrix();
}
function drawGL(front, flat, turning) {
  const { renderer, lens, photos, h } = gl;
  photos.forEach((ph) => {
    const { card, mesh, video } = ph;
    const c = last.get(card) || { hidden: true };
    const waiting = swipe && ph.k !== rows[ph.ri].x;
    const plain = flat && !turning && !waiting && ph.ri === front;
    card.classList.toggle('is-flat', plain);
    const dark = card.classList.contains('is-in') ? 0 : swipe ? 0.35 : 0.72; // photos still to come (meta-results.css ::after)
    ph.dark = plain || c.hidden ? dark : ph.dark + (dark - ph.dark) * 0.3;
    ph.words += ((waiting ? 0 : 1) - ph.words) * 0.2; // with the words on the card (meta-results.css .is-waiting)
    mesh.visible = !plain && !c.hidden;
    if (!mesh.visible) return;
    const b = ph.box.getBoundingClientRect();
    const u = mesh.material.uniforms;
    mesh.position.set(b.left + b.width / 2, h - b.top - b.height / 2, 0);
    mesh.scale.set(b.width, b.height, 1);
    u.uSize.value.set(b.width, b.height);
    const cs = getComputedStyle(ph.box);
    u.uRadius.value.set(parseFloat(cs.borderTopLeftRadius), parseFloat(cs.borderTopRightRadius));
    const film = video && video.readyState >= 2 && video.currentTime > 0;
    const tex = film ? ph.film : ph.still;
    if (film) tex.needsUpdate = true;
    u.uTex.value = tex;
    u.uHas.value = tex ? 1 : 0;
    if (tex) {
      const a = film ? video.videoWidth / video.videoHeight : tex.image.naturalWidth / tex.image.naturalHeight;
      const fit = a / (ph.box.offsetWidth / ph.box.offsetHeight);
      u.uFit.value.set(Math.min(1, 1 / fit), Math.min(1, fit));
    }
    const slide = Math.max(-1, Math.min(1, ph.ri - pos[ph.k]));
    u.uSlide.value = slide;
    u.uDark.value = ph.dark * (1 - 0.75 * Math.abs(slide)); // lighter away from the middle, so the sliver's colours show through the lens
    u.uShade.value.set(ph.over.offsetHeight / ph.box.offsetHeight, +c.text * ph.words);
    u.uAlpha.value = +c.op;
  });
  const rest = (L.peek + 10) / h; // at rest only the sliver below is under the lens
  const mix = (a, b) => a + (b - a) * side;
  lens.uniforms.uBand.value = mix(rest + (0.34 - rest) * energy, 0.34);
  lens.uniforms.uBend.value = mix(-0.75 * energy, -0.35); // these photos are taller than the Lookbook's: its -1 would push them into the sponsor line and the progress
  lens.uniforms.uCalm.value = mix((L.w / 2 + 4) / gl.w, 0.12);
  lens.uniforms.uRimMode.value = 1 - side;
  if (swipe) {
    // the zone without lens is the place of the cycle in front: at the left margin, and at the right one for the last cycle
    const step = L.w + CARD_GAP, end = gl.w - EDGE - L.w;
    const x = rowLeft(rows[front]), last2 = EDGE - step, last = end - 2 * step;
    const from = EDGE + (end - EDGE) * Math.max(0, Math.min(1, (last2 - x) / (last2 - last)));
    lens.uniforms.uClear.value.set(from / gl.w, (from + L.w) / gl.w);
  } else lens.uniforms.uClear.value.set(0, 0);
  lens.uniforms.uEnergy.value = Math.max(energy, 0.4);
  lens.uniforms.uTime.value = performance.now() / 1000;
  renderer.setRenderTarget(gl.target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(gl.scene, gl.camera);
  renderer.setRenderTarget(null);
  renderer.render(gl.post, gl.camera);
}

// Layout: the strip fills the space under the header, less the slivers and set gaps,
// unless the width runs out first (three photos plus side gutters)
let L = { h: 0, rowGap: 0, maxLag: 0, peek: PEEK };
let swipe = false;                   // phone layout: one cycle at a time
const EDGE = 16, CARD_GAP = 10;      // phone: side margin, space between two cycles
const CTA_W = 104;                   // computers: width of the quote button beside the strip (meta-results.css .ma-cta)
// Phone: where the row sits with its cycle r.x in front (the last one ends at the right margin)
function placeRow(r, drag = 0) {
  const room = 3 * L.w + 2 * CARD_GAP - (document.documentElement.clientWidth - 2 * EDGE);
  r.rest = EDGE - Math.min(r.x * (L.w + CARD_GAP), Math.max(0, room));
  r.row.style.setProperty('--x', `${r.rest + drag}px`);
  r.cards.forEach((c, k) => c.classList.toggle('is-waiting', swipe && k !== r.x));
}
const rowLeft = (r) => r.row.getBoundingClientRect().left; // where it is right now, also halfway through a swipe
function layout() {
  const root = document.body.style;
  const vw = document.documentElement.clientWidth; // without the scrollbar, like the stage
  const phone = vw <= 760;
  const top = header.offsetHeight;
  const avail = innerHeight - top;
  const gutter = phone ? 16 : 112; // room for the vertical sponsor line (kept on the right too, so the strip stays centred)
  const wByH = (avail - 2 * (PEEK + SET_GAP)) * 9 / 16 * 1.2;
  const wByW = (vw - 2 * gutter) / 3;
  // never so tall that a project touches the next one at rest (24px between sets at least)
  const wByGap = (avail - 2 * PEEK - 48) * 9 / 16;
  const base = Math.floor(Math.min(wByH, wByW, wByGap));
  // from that 9:16 size: 20% larger, each side as far as the screen allows (the photo crops a little when one
  // side runs out first), then 5% back
  let w = Math.floor(Math.min(base * 1.2, (vw - 2 * (phone ? 8 : 88)) / 3) * 0.95);
  // computers: the quote button stands in the right margin, so the strip leaves room for it (16px edge, 20px to the strip)
  if (!phone && quote) w = Math.min(w, Math.floor((vw - 2 * (CTA_W + 36)) / 3));
  let h = Math.floor(Math.min(base * 16 / 9 * 1.2, avail - 2 * PEEK - 48) * 0.95);
  swipe = phone && innerHeight > vw;
  document.body.classList.toggle('mk-swipe', swipe);
  const LINE = 61, floor = (quote ? quote.offsetTop : innerHeight - 62) - 12;
  if (swipe) {
    // above the photo the sponsor line (61px with its gap), under it the progress (32px), then room for the quote button
    h = Math.floor(Math.min(floor - 92 - LINE - 32, vw * 0.8 * 16 / 9));
    w = Math.floor(Math.min(vw * 0.8, h * 0.62)); // short screens crop the photo a little
  }
  // the photo sits in the middle of the space under the header; on phones sponsor line, photo and progress are centred as one,
  // between the logo and the quote button, but never up in the header's fade (it ends at 90px, styles.css .header::before)
  const mid = Math.round(swipe ? Math.max((top - 20 + floor + LINE - 32) / 2, 92 + LINE + h / 2) : top + avail / 2);
  // the neighbour (scaled) has its near edge exactly this many px inside the screen (phones: just outside it)
  const peek = swipe ? 0 : PEEK;
  L = { w, h, peek, rowGap: innerHeight - peek - mid + (NEIGHBOUR * h) / 2 };
  // cards of one column move together, so cap the stretch to the space between them, less 8px
  L.maxLag = Math.max(0, (L.rowGap - (h * (1 + NEIGHBOUR)) / 2 - 8) / h);
  // whole pixels, with an even height: a half pixel lets the card's background show as a line along the photo's edge
  h -= h % 2;
  const rowW = swipe ? vw - 2 * EDGE : 3 * w;
  root.setProperty('--card-w', `${w}px`);
  root.setProperty('--card-h', `${h}px`);
  root.setProperty('--top', `${top}px`);
  root.setProperty('--peek', `${PEEK}px`);
  root.setProperty('--row-top', `${mid - h / 2}px`);
  root.setProperty('--row-bottom', `${mid + h / 2}px`);
  root.setProperty('--row-left', `${(vw - rowW) / 2}px`);
  root.setProperty('--row-w', `${rowW}px`);
  // quote button and progress share a right edge: the page margin where there is room, closer to the edge where there is not
  root.setProperty('--side', `${Math.max(16, Math.min(parseFloat(getComputedStyle(header.firstElementChild).paddingRight), (vw - rowW) / 2 - CTA_W - 20))}px`);
  rows.forEach((r) => { r.row.style.top = `${mid}px`; r.row.style.left = swipe ? '' : `${Math.floor((vw - rowW) / 2)}px`; placeRow(r); });
  spacer.style.height = `${N * innerHeight}px`;
  sizeGL();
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

// The first time a project comes to rest its cycles play in order: a photo lights up, its bar fills and its CTR
// counts on from the one before it (the first from 0); then the next. The text keeps its [ ] and %
const COUNT = 300, PAUSE = 130; // ms: one count, then the next photo lights up this long before its own count
// (on phones each cycle waits until it is the one in front)
function playRow(r) {
  r.cards.forEach((card, k) => {
    if (r.played[k] || (swipe && k !== r.x)) return;
    r.played[k] = true;
    if (reduce) { card.classList.add('is-in', 'is-on'); return; }
    const start = swipe ? PAUSE : k * (COUNT + PAUSE);
    setTimeout(() => card.classList.add('is-in'), Math.max(0, start - PAUSE));
    setTimeout(() => {
      card.classList.add('is-on');
      const from = k ? num(r.texts[k - 1]) : 0;
      const to = num(r.texts[k]);
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(Math.max((now - t0) / COUNT, 0), 1);
        r.nums[k].textContent = r.texts[k].replace(/[0-9.]+/, (from + (to - from) * (1 - Math.pow(1 - p, 3))).toFixed(1));
        if (p < 1) requestAnimationFrame(step);
      };
      step(t0);
    }, start);
  });
}

let active = -1;
function setActive(i) {
  if (i === active) return;
  active = i;
  logoEls.forEach((el, k) => el.classList.toggle('is-shown', k === i));
  scramble(handleEl, `@${data[i].brand}`, 300);
  countEl.textContent = pad(i + 1);
  fillEl.style.width = `${((i + 1) / N) * 100}%`;
  rows.forEach((r, k) => r.row.querySelectorAll('video').forEach((v) => {
    if (k === i) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }));
}

const pos = [0, 1, 2].map(() => scrollY / innerHeight || 0);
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
  if (!innerHeight) { running = false; return; } // a window with no size yet: its first resize starts the loop again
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
      if (d > 1.5 || d < -0.9) { apply(c, '', '', true, '', false); return; }
      const lag = Math.min(Math.abs(target - pos[k]) * 0.12, 0.06, L.maxLag); // stretch: at most 6% taller, never into the next card
      const s = 1 - Math.min(Math.abs(d), 1) * (1 - NEIGHBOUR);
      const tf = `translateY(${(d * L.rowGap).toFixed(2)}px) scale(${(s * (1 - lag * 0.4)).toFixed(4)}, ${(s * (1 + lag)).toFixed(4)})`;
      const op = (d < 0 ? Math.max(0, 1 + d / 0.9) : 1 - Math.min(d, 1) * 0.45).toFixed(3); // gone by the time it is above
      const text = Math.max(0, 1 - Math.abs(d) * 2).toFixed(2);
      apply(c, tf, op, false, text, Math.abs(d) > 0.5);
    });
  });
  setActive(Math.max(0, Math.min(N - 1, Math.round(target))));

  if (settled) playRow(rows[active]);
  if (gl) {
    // the lens comes up with the speed (about 0.2 screens a frame at most) and draws back once the cards have stopped
    const raw = Math.pow(Math.min(Math.max(...vel.map(Math.abs)) / 0.18, 1), 0.75);
    energy += (raw - energy) * (raw > energy ? 0.35 : 0.15);
    if (settled && energy < 0.01) energy = 0;
    const still = settled && !energy;
    const turning = swipe && Math.abs(rowLeft(rows[active]) - rows[active].rest) > 0.5;
    // the side lens leaves at once when the projects move, and comes up again when they stop
    side = !swipe ? 0 : still ? Math.min(1, side + 0.07) : side * 0.6;
    drawGL(active, still, turning);
    const fading = swipe && gl.photos.some((ph) => ph.ri === active && Math.abs(ph.words - (ph.k === rows[active].x ? 1 : 0)) > 0.01);
    if (turning || fading || (swipe && side < 1)) { requestAnimationFrame(frame); return; }
  }
  if (settled && !energy) { running = false; return; }
  requestAnimationFrame(frame);
}
kick();
// any scroll (wheel, touch and keys all scroll) or resize wakes the loop again
addEventListener('scroll', kick, { passive: true });
addEventListener('resize', kick);

// One gesture = one project. A short lock swallows the rest of a trackpad flick so it does not skip two
let lockUntil = 0;
const menuOpen = () => document.body.classList.contains('nav-open');
const page = (dir) => {
  const now = performance.now();
  if (now < lockUntil || ZoomView.isOpen()) return;
  lockUntil = now + 700;
  go(Math.round(scrollY / innerHeight) + dir);
};
// Phone: bring the next (1) or previous (-1) cycle of this project to the front
const turn = (dir) => {
  const r = rows[active];
  if (!swipe || !r || ZoomView.isOpen()) return;
  r.x = Math.max(0, Math.min(r.cards.length - 1, r.x + dir));
  r.row.classList.add('is-turning');
  placeRow(r);
  playRow(r);
  kick();
};
// A click on a photo or video opens it in the zoom view the Lookbook uses (zoom-view.js: wheel/pinch zooms, drag moves,
// a click or Esc sends it back); on phones a tap on the cycle waiting at the edge brings it to the front first
stack.addEventListener('click', (e) => {
  const r = rows[active];
  const card = e.target.closest('.mk-cycle');
  const k = r ? r.cards.indexOf(card) : -1;
  if (k < 0) return;
  if (swipe && k !== r.x) { turn(Math.sign(k - r.x)); return; }
  const m = card.querySelector('img, video');
  const at = () => { const b = m.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
  if (m) ZoomView.open(m, at(), { getRect: at });
});

addEventListener('wheel', (e) => {
  if (menuOpen()) return;
  e.preventDefault();
  if (swipe && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    if (Math.abs(e.deltaX) < 2 || performance.now() < lockUntil) return;
    lockUntil = performance.now() + 700;
    turn(Math.sign(e.deltaX));
    return;
  }
  if (Math.abs(e.deltaY) < 2) return;
  page(Math.sign(e.deltaY));
}, { passive: false });

let touchX = 0, touchY = null, sideways = null; // sideways: decided by the first few px of the gesture
addEventListener('touchstart', (e) => {
  touchY = menuOpen() || ZoomView.isOpen() ? null : e.touches[0].clientY;
  touchX = e.touches[0].clientX;
  sideways = null;
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (touchY === null) return;
  e.preventDefault();
  const dx = e.touches[0].clientX - touchX, dy = e.touches[0].clientY - touchY;
  if (sideways === null && Math.hypot(dx, dy) > 8) sideways = swipe && Math.abs(dx) > Math.abs(dy);
  const r = rows[active];
  if (!sideways || !r) return;
  const end = (dx > 0 && r.x === 0) || (dx < 0 && r.x === r.cards.length - 1);
  r.row.classList.remove('is-turning');
  placeRow(r, end ? dx * 0.3 : dx); // follows the finger, with some resistance past the first and last
  kick();
}, { passive: false });
const touchDone = (e) => {
  if (touchY === null) return;
  const dx = touchX - e.changedTouches[0].clientX, dy = touchY - e.changedTouches[0].clientY;
  touchY = null;
  if (sideways) {
    turn(e.type === 'touchend' && Math.abs(dx) > 32 ? Math.sign(dx) : 0);
  } else if (e.type === 'touchend' && Math.abs(dy) > 24) page(Math.sign(dy));
};
addEventListener('touchend', touchDone);
addEventListener('touchcancel', touchDone);

addEventListener('keydown', (e) => {
  if (menuOpen() || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); page(1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); page(-1); }
  if (e.key === 'ArrowRight') turn(1);
  if (e.key === 'ArrowLeft') turn(-1);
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
