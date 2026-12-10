// Home hero "magnifier field": 5 rows of 9:16 tiles, as many columns as fit (Meta ads and lookbook photos from
// site-data.js in a checkerboard), no grid/collage images. Drag (mouse or finger) to slide the rows sideways: they ease after the finger
// at slightly different rates and lean with their speed, for an elastic feel; each
// row holds its tiles twice for a seamless loop, and on its own it drifts very slowly. Each tile grows and brightens by how close its centre is to the cursor;
// on touch screens an invisible cursor traces a slow figure-8 instead (off with reduced motion).
(() => {
  const hero = document.getElementById('hero');
  const field = hero && hero.querySelector('.lf-hero__field');
  const tag = hero && hero.querySelector('.lf-hero__tag');
  if (!field || typeof LOOKBOOK_SETS === 'undefined' || typeof META_COLUMNS === 'undefined') return;

  const DEFAULT_TAG = 'Drag to browse';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none)');

  // Every image appears once. Meta: round-robin across the folders so every product shows up.
  // Lookbook: photos from inside each set (first, middle, then quarter points), not cover.jpg, because several
  // covers are copies of one of their set's photos and would show up twice
  const metaPool = [];
  const folders = META_COLUMNS.map((c) => ({ label: c.label, items: c.items.filter((i) => typeof i === 'string') }));
  const longest = Math.max(...folders.map((c) => c.items.length));
  for (let i = 0; i < longest; i++) {
    folders.forEach((c) => { if (c.items[i]) metaPool.push({ src: c.items[i], label: c.label, n: c.items[i].match(/(\d+)\.\w+$/)[1] }); });
  }
  // Collage images (several photos in a grid in one file) read as clutter at tile size: never used here.
  // Checked by eye across every Meta and lookbook image; add a path when a new collage is added to site-data.js
  const GRID_IMAGES = new Set([
    'images/lookbook/6a-6a-on-beach/01.jpg', 'images/lookbook/6a-us-local-shoot/01.jpg',
    'images/lookbook/akoihaus-housewear/01.jpg', 'images/lookbook/akoihaus-housewear/06.jpg',
    'images/lookbook/cleartype-rebranding/01.jpg', 'images/lookbook/produktepr-rebranding-1/01.jpg',
    'images/lookbook/produktepr-rebranding-2/01.jpg', 'images/lookbook/yar-multiple/01.jpg',
  ]);
  const lookPool = [];
  const seen = new Set();
  [0, 0.5, 0.25, 0.75].forEach((at) => LOOKBOOK_SETS.forEach((s) => {
    // from this point in the set, the first photo that is neither a collage nor already taken
    for (let i = Math.floor(s.images.length * at); i < s.images.length; i++) {
      const src = s.images[i];
      if (GRID_IMAGES.has(src) || seen.has(src)) continue;
      seen.add(src);
      lookPool.push({ src, name: s.title.toLowerCase().startsWith(s.brand.toLowerCase()) ? s.title : s.brand + ' ' + s.title });
      return;
    }
  }));

  const ROWS = 5;
  let tiles = []; // { el, row, bx (centre x within the row track), label, k }
  let rows = []; // { el, off, dir }
  let cols = 0;
  let tileW = 100; // tile width at scale 1, px: the <img sizes> hint
  let pitch = 100, period = 100, cellH = 100, padL = 6, padT = 48, gapY = 6;
  function build() {
    field.textContent = '';
    tiles = [];
    rows = [];
    let m = 0, l = 0;
    for (let r = 0; r < ROWS; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'lf-hero__row';
      const picks = [];
      for (let c = 0; c < cols; c++) {
        const isMeta = (r + c) % 2 === 0; // checkerboard
        const d = isMeta ? metaPool[m++] : lookPool[l++];
        if (!d) break; // out of images: fewer tiles rather than a repeat
        picks.push({ d, isMeta });
      }
      // the row's tiles, then the same tiles again: when the first set has slid out, the copy is exactly in its place
      [0, 1].forEach((copy) => picks.forEach(({ d, isMeta }, c) => {
        const cell = document.createElement('div');
        cell.className = 'lf-hero__cell';
        const el = document.createElement('div');
        el.className = 'lf-hero__tile';
        // AVIF/WebP copies at the tile's size (image-data.js). Decorative: empty alt, and the field is aria-hidden.
        // sizes: the photo covers the 9:16 tile, so it is drawn as tall as the tile and as wide as its own aspect allows
        const [iw, ih] = IMG_SIZES[d.src] || [9, 16];
        const drawW = Math.max(tileW, (tileW * 16 / 9) * iw / ih);
        // first-screen photos: fetched first (fetchpriority high), never lazy; the second set repeats the same files
        el.appendChild(imgPicture(d.src, { sizes: `${Math.ceil(drawW)}px`, high: !copy }));
        cell.appendChild(el);
        rowEl.appendChild(cell);
        tiles.push({ el, row: r, i: copy * cols + c, label: isMeta ? `Meta ad · ${d.label} ${d.n}` : `Lookbook · ${d.name}`, k: -1 });
      }));
      field.appendChild(rowEl);
      rows.push({ el: rowEl, off: 0, base: 0, cur: 0, skew: 0 });
    }
    measure();
    rows.forEach((row, r) => { // rows start at different points
      row.base = -period * (r % 2 ? 0.6 : 0.2); row.off = row.base; row.cur = target; row.skew = 0;
      row.el.style.transform = `translate3d(${row.off.toFixed(2)}px, 0, 0)`;
    });
  }

  // The hero fills the screen under the nav minus the black ticker (styles.css: 100svh - --header-h - --ticker-h), so the ticker shows on the first screen
  const header = document.querySelector('.header');
  const ticker = hero.nextElementSibling && hero.nextElementSibling.classList.contains('ticker') ? hero.nextElementSibling : document.querySelector('.ticker');
  function setHeaderH() {
    document.documentElement.style.setProperty('--header-h', (header ? header.offsetHeight : 0) + 'px');
    document.documentElement.style.setProperty('--ticker-h', (ticker ? ticker.offsetHeight : 0) + 'px');
  }

  let width = 1;
  // Columns: as many 9:16 tiles (at the height 5 rows allow) as fit across, so the side spacing matches the row gap.
  // Returns true when the count changed and the tiles were rebuilt
  function fitColumns() {
    const cs = getComputedStyle(field);
    const gap = parseFloat(cs.rowGap) || 0;
    const ah = field.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const aw = field.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const tw = ((ah - gap * (ROWS - 1)) / ROWS) * 9 / 16;
    tileW = tw;
    const n = Math.max(3, Math.floor((aw + gap) / (tw + gap)));
    if (n === cols) return false;
    cols = n;
    build();
    return true;
  }
  // Cell = the field width split into cols; tile = the largest 9:16 box in a cell, times GROW
  // (a bit bigger than its cell, so at rest, scale 0.8, the rows sit close; a fully grown tile overlaps its neighbours a little)
  const GROW = 1.08;
  let tb = { left: 0, right: 0, top: 0, bottom: 0 };
  function measure() {
    const cs = getComputedStyle(field);
    const gx = parseFloat(cs.columnGap) || parseFloat(cs.rowGap) || 0;
    gapY = parseFloat(cs.rowGap) || 0;
    padL = parseFloat(cs.paddingLeft); padT = parseFloat(cs.paddingTop);
    const cw = (field.clientWidth - padL - parseFloat(cs.paddingRight) - gx * (cols - 1)) / cols;
    cellH = (field.clientHeight - padT - parseFloat(cs.paddingBottom) - gapY * (ROWS - 1)) / ROWS;
    const h = Math.min(cellH, cw * 16 / 9) * GROW;
    field.style.setProperty('--cell-w', cw.toFixed(2) + 'px');
    field.style.setProperty('--tile-w', (h * 9 / 16).toFixed(2) + 'px');
    field.style.setProperty('--tile-h', h.toFixed(2) + 'px');
    pitch = cw + gx;
    period = pitch * cols;
    tiles.forEach((t) => { t.bx = t.i * pitch + cw / 2; t.cy = padT + t.row * (cellH + gapY) + cellH / 2; t.k = -1; });
    width = hero.clientWidth || 1;
    // Tiles passing under the centre text (label, title) may only grow to k = 0.5, so the text stays readable
    const hr = hero.getBoundingClientRect();
    const boxes = [...hero.querySelectorAll('.lf-hero__center > *')].map((el) => el.getBoundingClientRect());
    tb = {
      left: Math.min(...boxes.map((b) => b.left)) - hr.left, right: Math.max(...boxes.map((b) => b.right)) - hr.left,
      top: Math.min(...boxes.map((b) => b.top)) - hr.top, bottom: Math.max(...boxes.map((b) => b.bottom)) - hr.top,
    };
  }

  // Every frame (while the hero is on screen): move the rows, then grow the tiles near the cursor
  let px = null, py = null;
  function apply() {
    const radius = width * 0.24;
    const halfW = pitch / 2, halfH = cellH / 2;
    let best = null, bestD = Infinity;
    tiles.forEach((t) => {
      const cx = padL + t.bx + rows[t.row].off;
      let k = 0;
      if (px !== null && cx > -pitch && cx < width + pitch) {
        const dx = (cx - px) * 1.6, dy = t.cy - py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const underText = cx + halfW > tb.left && cx - halfW < tb.right && t.cy + halfH > tb.top && t.cy - halfH < tb.bottom;
        k = Math.min(underText ? 0.5 : 1, Math.max(0, 1 - dist / radius));
        if (dist < bestD) { bestD = dist; best = t; }
      }
      k = Math.round(k * 1000) / 1000;
      if (k === t.k) return;
      t.k = k;
      const s = t.el.style;
      if (k === 0) { s.transform = s.opacity = s.zIndex = ''; return; }
      s.transform = `scale(${(0.8 + k * 0.2).toFixed(3)})`;
      s.opacity = (0.32 + k * 0.68).toFixed(3);
      s.zIndex = String(1 + Math.round(k * 100));
    });
    const text = best && bestD < radius ? best.label : DEFAULT_TAG;
    if (tag.textContent !== text) tag.textContent = text;
  }

  // Mouse: the tile under the cursor grows (the magnifier)
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || touch.matches) return;
    const r = hero.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top;
  });
  hero.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !touch.matches) px = py = null;
  });

  // Drag (mouse or finger) to slide the rows, alternately the other way. The finger moves a target; each row
  // eases after it at its own rate (outer rows lag more), so the field stretches and settles like something elastic,
  // and each row leans (skew) by its own speed. Letting go mid-swipe throws the target on, so the rows glide to a stop.
  // On its own the field drifts very slowly (DRIFT). Vertical swipes still scroll the page on phones (touch-action: pan-y in styles.css)
  let dragging = false, lastX = 0, lastT = 0, vel = 0, target = 0;
  const FOLLOW = [5.5, 7, 9, 7, 5.5]; // per-row follow rate (1/s): higher = tighter
  const DRIFT = 3; // px/s: on its own the field drifts very slowly (rows alternately left and right)
  const THROW = 0.32; // a fling carries the target this many seconds of its release speed further
  function render(dt) {
    let speedSum = 0;
    rows.forEach((row, r) => {
      const prev = row.cur || 0;
      const rate = FOLLOW[r % FOLLOW.length];
      row.cur = prev + (target - prev) * (1 - Math.exp(-rate * dt));
      if (Math.abs(target - row.cur) < 0.05) row.cur = target;
      const dir = r % 2 ? -1 : 1; // 1st, 3rd, 5th rows follow the drag; 2nd and 4th move the opposite way
      const v = dt > 0 ? (row.cur - prev) / dt * dir : 0; // px/s on screen
      speedSum += Math.abs(v);
      row.skew = (row.skew || 0) + (Math.max(-9, Math.min(9, -v * 0.006)) - (row.skew || 0)) * (1 - Math.exp(-12 * dt));
      if (Math.abs(row.skew) < 0.02) row.skew = 0;
      // keep the offset in (-period, 0]: the second copy takes over seamlessly
      row.off = ((((row.base + dir * row.cur) % period) - period) % period);
      row.el.style.transform = `translate3d(${row.off.toFixed(2)}px, 0, 0)` + (row.skew ? ` skewX(${row.skew.toFixed(2)}deg)` : '');
    });
    // the whole field draws back a little while it moves fast, and springs back as it settles
    const squeeze = Math.min(1, speedSum / rows.length / 2600);
    fieldScale += ((1 - squeeze * 0.05) - fieldScale) * (1 - Math.exp(-10 * dt));
    field.style.transform = fieldScale > 0.9995 ? '' : `scale(${fieldScale.toFixed(4)})`;
  }
  let fieldScale = 1;
  hero.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true; vel = 0; lastX = e.clientX; lastT = performance.now();
    target = rows.length ? rows[2 % rows.length].cur : target; // catch the field where it is
    hero.setPointerCapture(e.pointerId);
    hero.classList.add('is-dragging');
    if (e.pointerType === 'mouse') e.preventDefault(); // no text selection or image ghost
  });
  hero.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    vel = vel * 0.6 + (dx * 1000 / Math.max(now - lastT, 1)) * 0.4;
    lastX = e.clientX; lastT = now;
    target += dx;
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    hero.classList.remove('is-dragging');
    if (performance.now() - lastT < 80) target += Math.max(-4000, Math.min(4000, vel)) * THROW; // fling
    vel = 0;
  };
  hero.addEventListener('pointerup', endDrag);
  hero.addEventListener('pointercancel', endDrag);

  // One loop, only while the hero is on screen: the rows easing after the drag, and the magnifier; on touch screens
  // an invisible cursor also traces a slow figure-8 (off with reduced motion)
  let visible = true, start = performance.now(), last = start, raf = 0;
  function loop(now) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!dragging) target += DRIFT * dt;
    render(dt);
    if (touch.matches && !reduced.matches) {
      const t = (now - start) / 1000 * 0.35;
      const w = hero.clientWidth, h = hero.clientHeight;
      px = w / 2 + Math.sin(t) * w * 0.36; py = h / 2 + Math.sin(2 * t) * h * 0.32;
    } else if (touch.matches) px = py = null;
    apply();
    raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; startLoop(); }).observe(hero);

  [touch, reduced].forEach((q) => q.addEventListener('change', () => { px = py = null; }));
  const resize = () => { setHeaderH(); if (!fitColumns()) measure(); };
  addEventListener('resize', resize);
  window.addEventListener('load', resize);
  if (document.fonts) document.fonts.ready.then(measure); // the text box depends on the web font
  setHeaderH();
  fitColumns();
  startLoop();
})();
