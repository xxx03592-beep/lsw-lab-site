/* =========================================================
   Results (meta-ad-creatives) — 인터랙션
   - CTR 숫자를 이미지 위 오버레이로 이동
   - 계정 평균 대비 막대 + 화면 진입 시 숫자 카운트업
   - 모바일 스와이프 점 표시
   - 클릭 확대 라이트박스
   HTML은 그대로 두고, 기존 마크업(.lf-cycle 등)을 읽어서 동작함.
   ========================================================= */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NUM = /-?\d+(?:\.\d+)?/;
  const parse = (t) => { const m = (t || '').match(NUM); return m ? parseFloat(m[0]) : null; };
  const decimals = (t) => { const m = (t || '').match(NUM); return m && m[0].includes('.') ? m[0].split('.')[1].length : 0; };

  /* ---------- 라이트박스 ---------- */
  const dlg = document.createElement('dialog');
  dlg.className = 'lf-lightbox';
  dlg.setAttribute('aria-label', 'Creative preview');
  document.body.append(dlg);
  dlg.addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => dlg.replaceChildren());

  const largestSrc = (picture) => {
    const set = picture?.querySelector('source[type="image/avif"]')?.srcset
             || picture?.querySelector('source[type="image/webp"]')?.srcset;
    if (!set) return null;
    const last = set.split(',').pop().trim().split(/\s+/)[0];
    return last || null;
  };

  const openLightbox = (cycle) => {
    const video = cycle.querySelector('.lf-cycle__media video');
    let el;
    if (video) {
      el = video.cloneNode(true);
      el.muted = true; el.loop = true; el.playsInline = true; el.autoplay = true;
    } else {
      const img = cycle.querySelector('.lf-cycle__media img');
      el = new Image();
      el.src = largestSrc(img.closest('picture')) || img.currentSrc || img.src;
      el.alt = img.alt;
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'lf-lightbox__close';
    close.textContent = 'Close';
    dlg.replaceChildren(el, close);
    dlg.showModal();
    if (el.play) el.play().catch(() => {});
  };

  /* ---------- 스크롤 연동: 내릴수록 막대가 오른쪽으로 차고 CTR 숫자가 오름 ---------- */
  const tracks = []; // { grid, items: [{ fill, num, v, pct, dec, tpl }] }
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const render = () => {
    const vh = innerHeight;
    tracks.forEach(({ grid, items }) => {
      // 0 when the cards' top reaches the bottom of the screen, 1 once it has climbed to 35% from the top
      const p = clamp((vh - grid.getBoundingClientRect().top) / (vh * 0.65));
      items.forEach((it, k) => {
        const q = clamp(p * 1.3 - k * 0.15); // left card first, the next ones a little later
        const e = 1 - Math.pow(1 - q, 3);
        it.fill.style.width = `${it.pct * e}%`;
        it.num.textContent = it.tpl.replace('#', (it.v * e).toFixed(it.dec));
      });
    });
  };

  /* ---------- 프로젝트별 처리 ---------- */
  document.querySelectorAll('#results .lf-project').forEach((project) => {
    const grid = project.querySelector('.lf-results__grid');
    if (!grid) return;

    const avg = parse(project.querySelector('.lf-results__foot strong')?.textContent);
    const cycles = [...grid.querySelectorAll(':scope > .lf-cycle')];
    const vals = cycles.map((c) => parse(c.querySelector('.lf-cycle__num')?.textContent));
    const known = vals.filter((v) => v != null);
    const max = (Math.max(...known, avg || 0) * 1.2) || 1;
    const items = [];

    cycles.forEach((cycle, i) => {
      const media = cycle.querySelector(':scope > picture, :scope > video');
      const body = cycle.querySelector('.lf-cycle__body');
      const num = body?.querySelector('.lf-cycle__num');
      if (!media || !body || !num) return;
      const label = num.previousElementSibling; // "Link CTR" 라벨
      const title = cycle.querySelector('.lf-cycle__h')?.textContent.trim() || `Cycle ${i + 1}`;

      // 이미지 래퍼 + 확대 버튼 + 오버레이
      const wrap = document.createElement('div');
      wrap.className = 'lf-cycle__media';
      const zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.className = 'lf-cycle__zoom';
      zoom.setAttribute('aria-label', `Enlarge ${title} creative`);
      media.before(wrap);
      zoom.append(media);
      const overlay = document.createElement('div');
      overlay.className = 'lf-cycle__overlay';
      if (label?.classList.contains('lf-label')) overlay.append(label);
      overlay.append(num);
      wrap.append(zoom, overlay);
      zoom.addEventListener('click', () => openLightbox(cycle));

      // 평균 대비 막대
      const v = vals[i];
      if (v == null) return;
      const bar = document.createElement('div');
      bar.className = 'lf-ctr';
      const diff = avg != null ? v - avg : null;
      bar.innerHTML =
        `<div class="lf-ctr__track" aria-hidden="true"><span class="lf-ctr__fill"></span>` +
        (avg != null ? `<span class="lf-ctr__avg" style="left:${(avg / max) * 100}%"></span>` : '') +
        `</div><div class="lf-ctr__meta">` +
        `<span class="lf-ctr__diff">${diff != null ? `${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)}%p vs avg` : ''}</span>` +
        `<span>${avg != null ? `Avg ${avg}%` : ''}</span></div>`;
      body.insertBefore(bar, body.querySelector('.lf-cycle__angle'));

      const fill = bar.querySelector('.lf-ctr__fill');
      const pct = (v / max) * 100;
      const original = num.textContent;
      if (reduce) { fill.style.width = `${pct}%`; return; } // full bar and the real number, no motion
      items.push({ fill, num, v, pct, dec: decimals(original), tpl: original.replace(NUM, '#') });
    });
    if (items.length) tracks.push({ grid, items });

    // 모바일 스와이프 점
    const dots = document.createElement('div');
    dots.className = 'lf-dots';
    const buttons = cycles.map((cycle, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Show cycle ${i + 1}`);
      b.setAttribute('aria-current', i === 0 ? 'true' : 'false');
      b.addEventListener('click', () => {
        grid.scrollTo({ left: cycle.offsetLeft - grid.firstElementChild.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      });
      dots.append(b);
      return b;
    });
    grid.after(dots);

    // 현재 보이는 카드에 맞춰 점 갱신 (스크롤 위치 기준)
    let ticking = false;
    const syncDots = () => {
      ticking = false;
      const stepW = cycles.length > 1 ? cycles[1].offsetLeft - cycles[0].offsetLeft : 1;
      const atEnd = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2;
      const idx = atEnd && grid.scrollLeft > 0
        ? cycles.length - 1
        : Math.max(0, Math.min(cycles.length - 1, Math.round(grid.scrollLeft / stepW)));
      buttons.forEach((b, k) => b.setAttribute('aria-current', k === idx ? 'true' : 'false'));
    };
    grid.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(syncDots); }
    }, { passive: true });
    addEventListener('resize', syncDots);
    syncDots();
  });

  if (tracks.length) {
    let queued = false;
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    render();
  }
})();
