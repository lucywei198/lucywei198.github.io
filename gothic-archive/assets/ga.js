{
  const d = document, root = d.documentElement;
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  /* menu overlay (phone) */
  const menu = d.querySelector('.menu');
  const openers = [...d.querySelectorAll('[data-menu]')];
  const setMenu = on => {
    if (!menu) return;
    menu.classList.toggle('open', on);
    openers.forEach(b => b.setAttribute('aria-expanded', on));
    menu.setAttribute('aria-hidden', !on);
    root.style.overflow = on ? 'hidden' : '';
    if (on) { const a = menu.querySelector('nav a'); a && setTimeout(() => a.focus(), 300); }
  };
  openers.forEach(b => b.addEventListener('click', () => setMenu(!menu.classList.contains('open'))));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu && menu.classList.contains('open')) setMenu(false); });

  /* threshold: emblem follows the pointer, Enter key opens the archive */
  const emb = d.querySelector('.door .emb img');
  if (emb && !RM) {
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      emb.style.setProperty('--px', ((e.clientX / innerWidth - .5) * -24).toFixed(1) + 'px');
      emb.style.setProperty('--py', ((e.clientY / innerHeight - .5) * -16).toFixed(1) + 'px');
    }, { passive: true });
  }
  const enter = d.querySelector('.enter');
  if (enter) addEventListener('keydown', e => { if (e.key === 'Enter' && d.activeElement === d.body) location.href = enter.href; });

  /* entry pages: slow parallax on the background photo */
  const bg = d.querySelector('.ent-bg');
  if (bg && !RM) {
    let tick = false;
    addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { bg.style.setProperty('--sy', (scrollY * 0.12).toFixed(1)); bg.style.setProperty('--o', Math.max(0.3, 0.9 - scrollY / 900).toFixed(3)); tick = false; }); }, { passive: true });
  }

  /* the wall: a map you can drag in any direction, zoom, and fly around */
  const stage = d.querySelector('.stage');
  if (stage) {
    const wrap = stage.parentElement, sizer = stage.querySelector('.sizer'), wall = stage.querySelector('.wall');
    const W = +wall.dataset.w, H = +wall.dataset.h;
    const out = d.querySelector('.scale output');
    const [minus, plus] = d.querySelectorAll('.scale button');
    const mini = wrap.querySelector('.mini'), mview = mini && mini.querySelector('.mm-view');
    const hint = wrap.querySelector('.hint');
    const MAX = 1.6;
    let s = 1, anim = 0, mom = 0;
    const sw = () => stage.clientWidth, sh = () => stage.clientHeight;
    const fitS = () => Math.min((sw() - 40) / W, (sh() - 40) / H);
    const clampS = v => Math.min(MAX, Math.max(Math.min(0.2, fitS()), v));
    const mm = () => {
      if (!mview) return;
      const vx = (stage.scrollLeft - sizer.offsetLeft) / s, vy = (stage.scrollTop - sizer.offsetTop) / s;
      const x0 = Math.max(0, vx), y0 = Math.max(0, vy), x1 = Math.min(W, vx + sw() / s), y1 = Math.min(H, vy + sh() / s);
      mview.style.cssText = `left:${x0 / W * 100}%;top:${y0 / H * 100}%;width:${(x1 - x0) / W * 100}%;height:${(y1 - y0) / H * 100}%`;
    };
    const setView = (ns, wx, wy, px = sw() / 2, py = sh() / 2) => {
      s = clampS(ns);
      sizer.style.width = W * s + 'px'; sizer.style.height = H * s + 'px';
      wall.style.transform = `scale(${s})`;
      stage.scrollLeft = wx * s + sizer.offsetLeft - px;
      stage.scrollTop = wy * s + sizer.offsetTop - py;
      if (out) out.textContent = Math.round(s * 100) + '%';
      mm();
    };
    const center = () => ({ x: (stage.scrollLeft + sw() / 2 - sizer.offsetLeft) / s, y: (stage.scrollTop + sh() / 2 - sizer.offsetTop) / s });
    const at = (px, py) => ({ x: (stage.scrollLeft + px - sizer.offsetLeft) / s, y: (stage.scrollTop + py - sizer.offsetTop) / s });
    const stopAll = () => { cancelAnimationFrame(anim); cancelAnimationFrame(mom); };
    const flyTo = (ts, tx, ty, dur = 900, done) => {
      stopAll();
      if (RM) { setView(ts, tx, ty); done && done(); return; }
      const c = center(), s0 = s, s1 = clampS(ts), t0 = performance.now();
      const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), q = ease(k);
        setView(Math.exp(Math.log(s0) + (Math.log(s1) - Math.log(s0)) * q), c.x + (tx - c.x) * q, c.y + (ty - c.y) * q);
        if (k < 1) anim = requestAnimationFrame(step); else done && done();
      };
      anim = requestAnimationFrame(step);
    };
    const startS = () => innerWidth < 600 ? .5 : innerWidth < 1000 ? .58 : .7;
    const [cx0, cy0] = (wall.dataset.start || `${W / 2},${H / 2}`).split(',').map(Number);
    const homeView = () => setView(startS(), cx0, cy0);
    homeView();
    stage.addEventListener('scroll', () => requestAnimationFrame(mm), { passive: true });
    const fade = () => { if (hint && !hint.classList.contains('gone')) hint.classList.add('gone'); };
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(t => stage.addEventListener(t, () => setTimeout(fade, 900), { once: true, passive: true }));
    setTimeout(fade, 7000);
    let rz; addEventListener('resize', () => { clearTimeout(rz); const c = center(); rz = setTimeout(() => setView(s, c.x, c.y), 120); });

    /* zoom: buttons, keys, Ctrl/⌘ + wheel (and trackpad pinch), double-click, two-finger pinch */
    const step = k => { const c = center(); flyTo(s * (k > 0 ? 1.35 : 1 / 1.35), c.x, c.y, 320); };
    minus && minus.addEventListener('click', () => step(-1));
    plus && plus.addEventListener('click', () => step(1));
    const fitBtn = d.querySelector('.tool.fit');
    fitBtn && fitBtn.addEventListener('click', () => flyTo(fitS(), W / 2, H / 2));
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      if (e.key === '+' || e.key === '=') step(1);
      if (e.key === '-' || e.key === '_') step(-1);
      if (e.key === '0') flyTo(fitS(), W / 2, H / 2);
    });
    stage.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); stopAll();
      const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, p0 = at(px, py);
      setView(s * Math.exp(-e.deltaY * 0.0025), p0.x, p0.y, px, py);
    }, { passive: false });
    stage.addEventListener('dblclick', e => {
      if (e.target.closest('.it')) return;
      const r = stage.getBoundingClientRect(), p0 = at(e.clientX - r.left, e.clientY - r.top);
      flyTo(s * 1.6, p0.x, p0.y, 450);
    });
    let pinch = null;
    stage.addEventListener('touchstart', e => {
      if (e.touches.length !== 2) return;
      stopAll();
      const [a, b] = e.touches, r = stage.getBoundingClientRect();
      const px = (a.clientX + b.clientX) / 2 - r.left, py = (a.clientY + b.clientY) / 2 - r.top;
      pinch = { dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), s, p: at(px, py) };
    }, { passive: true });
    stage.addEventListener('touchmove', e => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const [a, b] = e.touches, r = stage.getBoundingClientRect();
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      setView(pinch.s * dist / pinch.dist, pinch.p.x, pinch.p.y, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top);
      fade();
    }, { passive: false });
    stage.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; });

    /* mouse drag with momentum (touch pans natively, in both directions) */
    let down = false, moved = false, sx = 0, sy = 0, sl = 0, st = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0;
    stage.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      stopAll(); down = true; moved = false;
      sx = lx = e.clientX; sy = ly = e.clientY; sl = stage.scrollLeft; st = stage.scrollTop; lt = performance.now(); vx = vy = 0;
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 5) { moved = true; stage.classList.add('drag'); fade(); }
      if (!moved) return;
      stage.scrollLeft = sl - dx; stage.scrollTop = st - dy;
      const now = performance.now(), dt = Math.max(1, now - lt);
      vx = .7 * ((e.clientX - lx) / dt) + .3 * vx; vy = .7 * ((e.clientY - ly) / dt) + .3 * vy;
      lx = e.clientX; ly = e.clientY; lt = now;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false; stage.classList.remove('drag');
      if (!moved || RM || performance.now() - lt > 90) return;
      let last = performance.now();
      const glide = now => {
        const dt = now - last; last = now;
        stage.scrollLeft -= vx * dt; stage.scrollTop -= vy * dt;
        const f = Math.pow(.93, dt / 16); vx *= f; vy *= f;
        if (Math.hypot(vx, vy) > .02) mom = requestAnimationFrame(glide);
      };
      mom = requestAnimationFrame(glide);
    });
    stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

    /* minimap: click or drag to move the view */
    if (mini) {
      let md = false;
      const go = (e, smooth) => {
        const r = mini.getBoundingClientRect();
        const wx = (e.clientX - r.left) / r.width * W, wy = (e.clientY - r.top) / r.height * H;
        if (smooth) flyTo(s, wx, wy, 450); else { stopAll(); setView(s, wx, wy); }
      };
      mini.addEventListener('pointerdown', e => { md = true; mini.setPointerCapture(e.pointerId); go(e, true); fade(); });
      mini.addEventListener('pointermove', e => { if (md && e.buttons) go(e, false); });
      mini.addEventListener('pointerup', () => { md = false; });
    }

    /* lantern light follows the mouse over the wall */
    if (!RM) {
      wrap.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = wrap.getBoundingClientRect();
        wrap.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        wrap.style.setProperty('--my', (e.clientY - r.top) + 'px');
        wrap.classList.add('lit');
      });
      wrap.addEventListener('pointerleave', () => wrap.classList.remove('lit'));
    }

    /* filters fly to their part of the wall; also kept in the address as #music etc. */
    const chips = [...d.querySelectorAll('.chip')];
    const items = [...wall.querySelectorAll('.it,.zone')], mits = mini ? [...mini.querySelectorAll('.mm-it')] : [];
    const zones = Object.fromEntries([...wall.querySelectorAll('.zone')].map(z => [z.dataset.c, z.dataset.box.split(',').map(Number)]));
    const setF = (f, fly = true) => {
      chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === f));
      [wall, mini].forEach(el => { if (!el) return; if (f === 'all') el.removeAttribute('data-f'); else el.dataset.f = f; });
      items.concat(mits).forEach(it => it.classList.toggle('on', f === 'all' || it.dataset.c === f));
      if (history.replaceState) history.replaceState(null, '', f === 'all' ? location.pathname : '#' + f);
      if (!fly) return;
      if (f === 'all') { flyTo(fitS(), W / 2, H / 2); return; }
      const [bx, by, bw, bh] = zones[f];
      flyTo(Math.min(1, sw() / (bw + 140), sh() / (bh + 100)), bx + bw / 2, by + bh / 2);
    };
    chips.forEach(c => c.addEventListener('click', () => setF(c.dataset.f)));
    const h = location.hash.slice(1);
    if (chips.some(c => c.dataset.f === h)) setF(h);

    /* wander: fly to a random entry and light it up */
    const links = [...wall.querySelectorAll('a.it')];
    let lastW = -1;
    const wander = d.querySelector('.tool.wander');
    wander && wander.addEventListener('click', () => {
      const pool = links.filter(l => !wall.dataset.f || l.classList.contains('on'));
      let i; do { i = Math.floor(Math.random() * pool.length); } while (pool.length > 1 && i === lastW);
      lastW = i;
      const el = pool[i];
      el.classList.remove('ping');
      flyTo(Math.max(s, innerWidth < 600 ? .7 : .9), el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2 + 30, 1000, () => {
        void el.offsetWidth; el.classList.add('ping'); el.focus({ preventScroll: true });
      });
    });
  }

  /* entrance: embers drifting up */
  const cv = d.querySelector('.embers');
  if (cv && !RM && cv.getContext) {
    const ctx = cv.getContext('2d'), P = [];
    let w = 0, h = 0;
    const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const reset = (p, init) => { p.x = Math.random() * w; p.y = init ? Math.random() * h : h + 10; p.r = .7 + Math.random() * 1.9; p.vy = .25 + Math.random() * .75; p.vx = (Math.random() - .5) * .3; p.a = .35 + Math.random() * .6; p.t = Math.random() * 6.28; p.g = 90 + Math.random() * 70 | 0; };
    size(); addEventListener('resize', size);
    for (let i = 0, n = innerWidth < 600 ? 28 : 52; i < n; i++) { const p = {}; reset(p, true); P.push(p); }
    const loop = () => {
      ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
      for (const p of P) {
        p.t += .03; p.x += p.vx + Math.sin(p.t) * .25; p.y -= p.vy;
        if (p.y < -12) reset(p, false);
        const a = p.a * (.6 + .4 * Math.sin(p.t * 3)), R = p.r * 4;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, `rgba(255,${p.g},70,${a})`); g.addColorStop(1, 'rgba(255,30,10,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* entry pages: ← → between entries, cover tilts toward the pointer */
  const pn = d.querySelector('.pn');
  if (pn) addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft') location.href = pn.children[0].href;
    if (e.key === 'ArrowRight') location.href = pn.children[1].href;
  });
  const cover = d.querySelector('.cover');
  if (cover && !RM) {
    cover.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = cover.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      cover.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); cover.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
    });
    cover.addEventListener('pointerleave', () => { cover.style.setProperty('--ry', '0deg'); cover.style.setProperty('--rx', '0deg'); });
  }

  /* lightbox: wall references and entry covers */
  const zs = [...d.querySelectorAll('[data-full]')];
  if (zs.length) {
    const lb = d.createElement('dialog');
    lb.className = 'lb';
    lb.setAttribute('aria-label', 'Image');
    lb.innerHTML = '<button class="lb-x" type="button" aria-label="Close">×</button><div class="lb-in"><img alt=""><p></p></div>';
    d.body.appendChild(lb);
    const im = lb.querySelector('img'), cap = lb.querySelector('p');
    const close = () => { try { lb.close(); } catch (e) { lb.removeAttribute('open'); } };
    zs.forEach(z => z.addEventListener('click', e => {
      e.preventDefault();
      im.src = z.dataset.full; im.alt = z.dataset.cap || ''; cap.textContent = z.dataset.cap || '';
      try { lb.showModal(); } catch (er) { lb.setAttribute('open', ''); }
    }));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-in')) close(); });
  }

  /* reveal on scroll (everything is visible without JS) */
  const rvs = [...d.querySelectorAll('.rv')];
  if (rvs.length) {
    if (RM || !('IntersectionObserver' in window)) rvs.forEach(r => r.classList.add('in'));
    else {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
      rvs.forEach(r => io.observe(r));
    }
  }

  /* feedback form: there is no server on a static site, so it opens an email */
  const form = d.querySelector('form.form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const msg = form.querySelector('#comment').value.trim();
    const from = form.querySelector('#email').value.trim();
    const note = form.querySelector('.note');
    if (!msg) { note.textContent = 'Write a comment first.'; form.querySelector('#comment').focus(); return; }
    const body = msg + (from ? '\n\nFrom: ' + from : '');
    location.href = 'mailto:' + form.dataset.to + '?subject=' + encodeURIComponent('Gothic Archive feedback') + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should open with the comment filled in. If it does not, write to ' + form.dataset.to + '.';
  });
}
