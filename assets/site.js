{
  const d = document;
  d.documentElement.classList.add('js');
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const YMIN = 1979, YMAX = 2048;

  /* live New York clock */
  const clocks = [...d.querySelectorAll('[data-clock]')];
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const tick = () => { const t = 'NYC ' + fmt.format(new Date()); clocks.forEach(c => { c.textContent = t; }); };
    tick(); setInterval(tick, 1000);
  }
  const now = d.querySelector('[data-now]');
  if (now) {
    const f2 = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
    now.textContent = f2.format(new Date()).replace(',', '').toUpperCase();
  }

  /* type sizing: [data-fill] grows each line to the container width; [data-fit] only shrinks a word that overflows */
  const fills = [...d.querySelectorAll('[data-fill]')];
  const fits = [...d.querySelectorAll('[data-fit]')];
  const fitOne = el => {
    el.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
    while (el.scrollWidth > el.clientWidth + 1 && fs > 18 && n < 50) { fs *= 0.94; el.style.fontSize = fs + 'px'; n++; }
  };
  const fillOne = el => {
    const lines = [...el.children];
    const keep = el.style.getPropertyValue('--yr');
    el.style.setProperty('--yr', YMIN);
    el.style.fontSize = '100px';
    const w = Math.max(...lines.map(s => s.getBoundingClientRect().width));
    const cw = el.clientWidth;
    if (w > 0) el.style.fontSize = Math.min(100 * cw / w, innerHeight * 0.4) + 'px';
    let fs = parseFloat(el.style.fontSize), n = 0;
    while (Math.max(...lines.map(s => s.getBoundingClientRect().width)) > cw + 1 && n < 30) { fs *= 0.97; el.style.fontSize = fs + 'px'; n++; }
    if (keep) el.style.setProperty('--yr', keep);
  };
  const sizeAll = () => { fills.forEach(fillOne); fits.forEach(fitOne); };
  sizeAll();
  if (d.fonts) {
    if (d.fonts.ready) d.fonts.ready.then(sizeAll);
    d.fonts.addEventListener && d.fonts.addEventListener('loadingdone', sizeAll);
    if (d.fonts.load) d.fonts.load('400 100px "Climate Crisis"').then(sizeAll).catch(() => {});
  }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(sizeAll, 120); });

  /* the name melts along Climate Crisis' YEAR axis: pointer across the hero, or scrolling away */
  const melts = [...d.querySelectorAll('[data-melt]')];
  const axis = d.querySelector('[data-axis]');
  if (melts.length) {
    const hero = melts[0].closest('section') || d.body;
    let px = 0, sp = 0, target = YMIN, cur = RM ? YMIN : YMAX, running = false;
    const set = v => { const y = Math.round(v); melts.forEach(m => m.style.setProperty('--yr', y)); if (axis) axis.textContent = y; };
    const loop = () => {
      cur += (target - cur) * 0.07;
      set(cur);
      if (Math.abs(target - cur) > 0.4) requestAnimationFrame(loop); else { cur = target; set(cur); running = false; }
    };
    const kick = () => { target = YMIN + (YMAX - YMIN) * Math.max(px, sp); if (!running && !RM) { running = true; requestAnimationFrame(loop); } };
    if (RM) set(YMIN); else kick();
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      px = (e.clientY >= r.top && e.clientY <= r.bottom) ? Math.min(1, Math.max(0, e.clientX / innerWidth)) : 0;
      kick();
    }, { passive: true });
    addEventListener('scroll', () => { sp = Math.min(1, scrollY / (innerHeight * 0.85)); kick(); }, { passive: true });
  }

  /* the receipt prints when it scrolls into view */
  const rc = d.querySelector('.receipt');
  const print = () => { if (!rc) return; rc.classList.remove('wait', 'printing'); void rc.offsetWidth; rc.classList.add('printing'); };
  if (rc && !RM && 'IntersectionObserver' in window) {
    rc.classList.add('wait');
    const pio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { print(); pio.disconnect(); } }, { threshold: 0.12 });
    pio.observe(rc.parentElement);
  }
  const rp = d.querySelector('[data-reprint]');
  if (rp) rp.addEventListener('click', () => { if (!RM) print(); });

  /* image trail over the name: follows the mouse; on touch it drifts in by itself */
  const trail = d.querySelector('.trail');
  if (trail && !RM) {
    let srcs = [];
    try { srcs = JSON.parse(trail.dataset.srcs || '[]'); } catch (e) {}
    const hero = trail.parentElement;
    let k = 0, lx = -999, ly = -999, live = 0;
    const pre = () => srcs.forEach(s => { const im = new Image(); im.src = s; });
    if (srcs.length) setTimeout(pre, 600);
    const spawn = (x, y) => {
      if (!srcs.length || live > 10) return;
      const im = d.createElement('img');
      im.src = srcs[k++ % srcs.length]; im.alt = ''; im.decoding = 'async';
      im.style.left = x + 'px'; im.style.top = y + 'px';
      im.style.setProperty('--r', (Math.random() * 14 - 7).toFixed(1) + 'deg');
      live++;
      im.addEventListener('animationend', () => { im.remove(); live--; });
      trail.appendChild(im);
    };
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (Math.hypot(x - lx, y - ly) > 110) { spawn(x, y); lx = x; ly = y; }
    }, { passive: true });
    const coarse = matchMedia('(hover: none)').matches;
    if (coarse && 'IntersectionObserver' in window) {
      let tm = 0;
      const drift = () => { const w = hero.clientWidth, h = hero.clientHeight; spawn(w * (0.2 + Math.random() * 0.6), h * (0.22 + Math.random() * 0.5)); };
      new IntersectionObserver(es => es.forEach(e => {
        clearInterval(tm);
        if (e.isIntersecting) { drift(); tm = setInterval(drift, 1100); }
      }), { threshold: 0.3 }).observe(hero);
    }
  }

  /* cursor bubble: grows and names the action over anything with data-cur (mouse only) */
  if (!RM && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const c = d.createElement('div');
    c.className = 'cur'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<span></span>';
    d.body.appendChild(c);
    const lab = c.firstChild;
    let x = -100, y = -100, cx = -100, cy = -100, run = false;
    const loop = () => {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      c.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      if (Math.abs(x - cx) + Math.abs(y - cy) > 0.3) requestAnimationFrame(loop); else run = false;
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY; c.classList.add('on');
      if (!run) { run = true; requestAnimationFrame(loop); }
      const t = e.target.closest && e.target.closest('[data-cur]');
      if (t) { lab.textContent = t.dataset.cur; c.classList.add('grow'); } else c.classList.remove('grow');
    }, { passive: true });
    d.documentElement.addEventListener('mouseleave', () => c.classList.remove('on'));
  }

  /* tiles: a second video plays on hover (loaded only when first wanted) */
  d.querySelectorAll('.tile').forEach(t => {
    const hv = t.querySelector('video.hv');
    if (!hv || RM) return;
    const on = () => { if (!hv.src) hv.src = hv.dataset.src; hv.classList.add('on'); const p = hv.play(); if (p) p.catch(() => {}); };
    const off = () => { hv.classList.remove('on'); hv.pause(); };
    t.addEventListener('mouseenter', on); t.addEventListener('mouseleave', off);
    t.addEventListener('focus', on); t.addEventListener('blur', off);
  });

  /* galleries: native horizontal scroll, buttons, arrow keys, mouse drag */
  d.querySelectorAll('.gal').forEach(g => {
    const tr = g.querySelector('.gal-track');
    if (!tr) return;
    const figs = [...tr.children], cnt = g.querySelector('.gal-count');
    const [pv, nx] = g.querySelectorAll('.gal-btns button');
    const padL = () => parseFloat(getComputedStyle(tr).paddingLeft) || 0;
    const cur = () => { let best = 0, bd = 1e9; figs.forEach((f, i) => { const dd = Math.abs(f.offsetLeft - padL() - tr.scrollLeft); if (dd < bd) { bd = dd; best = i; } }); return best; };
    const pad = n => String(n).padStart(2, '0');
    const upd = () => { if (cnt) cnt.textContent = pad(cur() + 1) + ' / ' + pad(figs.length); };
    const go = k => { const i = Math.max(0, Math.min(figs.length - 1, cur() + k)); tr.scrollTo({ left: figs[i].offsetLeft - padL(), behavior: RM ? 'auto' : 'smooth' }); };
    if (pv) pv.addEventListener('click', () => go(-1));
    if (nx) nx.addEventListener('click', () => go(1));
    tr.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    upd();
    let down = false, sx = 0, sl = 0, moved = false;
    tr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; sx = e.clientX; sl = tr.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; tr.style.scrollSnapType = 'none'; tr.scrollLeft = sl - dx; } });
    addEventListener('pointerup', () => { if (!down) return; down = false; if (moved) { tr.style.scrollSnapType = ''; go(0); } });
    tr.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  /* header backdrop once the page scrolls */
  const sc = () => d.documentElement.classList.toggle('scrolled', scrollY > 40);
  sc(); addEventListener('scroll', sc, { passive: true });

  /* videos: play only while on screen, click to pause; no autoplay for reduced motion */
  const vids = [...d.querySelectorAll('video.v')];
  if (vids.length) {
    if (RM) vids.forEach(v => { v.removeAttribute('autoplay'); v.pause(); if (!v.closest('a')) v.controls = true; });
    else if ('IntersectionObserver' in window) {
      const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { const pr = v.play(); if (pr) pr.catch(() => {}); } else v.pause(); }), { threshold: 0.15 });
      vids.forEach(v => vio.observe(v));
    }
    vids.filter(v => !v.closest('a')).forEach(v => v.addEventListener('click', () => { if (v.paused) { const pr = v.play(); if (pr) pr.catch(() => {}); } else v.pause(); }));
  }

  /* reveal on scroll (content is visible without JS) */
  const rvs = [...d.querySelectorAll('.rv')];
  if (rvs.length) {
    if (RM || !('IntersectionObserver' in window)) rvs.forEach(r => r.classList.add('in'));
    else {
      const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      rvs.forEach(r => rio.observe(r));
    }
  }

  /* lightbox for every [data-zoom] image */
  const zs = [...d.querySelectorAll('img[data-zoom]')];
  if (zs.length) {
    const lb = d.createElement('dialog');
    lb.className = 'lb';
    lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = '<div class="lb-in"><div class="lb-bar"><span class="lb-cap"></span><button type="button" class="lb-x">Close</button></div><img alt=""><div class="lb-nav"><button type="button" class="lb-p" aria-label="Previous image">←</button><button type="button" class="lb-n" aria-label="Next image">→</button></div></div>';
    d.body.appendChild(lb);
    const im = lb.querySelector('img'), cap = lb.querySelector('.lb-cap');
    let at = 0;
    const show = i => { at = (i + zs.length) % zs.length; const z = zs[at]; im.src = z.currentSrc || z.src; im.alt = z.alt; cap.textContent = z.alt; };
    const open = i => { show(i); try { lb.showModal(); } catch (e) { lb.setAttribute('open', ''); } };
    const close = () => { try { lb.close(); } catch (e) { lb.removeAttribute('open'); } };
    zs.forEach((z, i) => z.addEventListener('click', () => open(i)));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-p').addEventListener('click', () => show(at - 1));
    lb.querySelector('.lb-n').addEventListener('click', () => show(at + 1));
    im.addEventListener('click', close);
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  }
}
