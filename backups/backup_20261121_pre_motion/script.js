/* ==========================================================
   PEY MEDYA — Etkileşim Motoru (v5 · 2026)
   "Fikri Kadraja Alıyoruz" · 360° Dijital Medya Ajansı

   Modüller:
   0.  SVG ikon sprite
   1.  Başlatıcı / koordinatör
   2.  Custom cursor (kamera nişangahı)
   3.  Loading screen
   4.  Scroll progress bar
   5.  Sayfa geçişi
   6.  Navigasyon
   7.  Reveal sistemi (IntersectionObserver)
   8.  Sayaçlar
   9.  REC Vizörü Hero
   10. Magnetic butonlar
   11. Hizmetler sekmeleri
   12. Proje planlayıcı (Resend Studio Editörü)
   13. 3D eğim (tilt)
   14. Portfolyo şeridi (drag-scroll)
   15. Lightbox
   16. Filtre & Antigravity Sektörel Senaryo Seçici
   17. SSS
   18. İletişim formu
   19. Alt menü takibi
   20. Ambient orbs & Bento Spotlight
   21. Linear Analitik & Pulse Etkileşimi
   22. Raycast ⌘K Komut Merkezi (Command Palette)
   ========================================================== */
'use strict';

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = window.matchMedia('(pointer: coarse)').matches;
const INSTA_URL = 'https://www.instagram.com/peymedya/?hl=tr';
const MAIL_TO = 'iletisim@peymedya.com';

/* ──────────────────────────────────────────
   0. İKON SPRITE
────────────────────────────────────────── */
const ICONS = {
  arrow:     'M5 12h14M13 6l6 6-6 6',
  check:     'M20 6 9 17l-5-5',
  plus:      'M12 5v14M5 12h14',
  x:         'M18 6 6 18M6 6l12 12',
  left:      'm15 18-6-6 6-6',
  right:     'm9 18 6-6-6-6',
  expand:    'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  search:    'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  command:   'M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z',
  bolt:      'M13 2 3 14h9l-1 8 10-12h-9l1-8z',
  shield:    'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  users:     'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM21 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  video:     'M3 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM15 10.5 22 7v10l-7-3.5',
  megaphone: 'M3 11l18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6',
  pen:       'M12 19l7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5zM2 2l7.6 7.6M11 11m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  globe:     'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z',
  code:      'M16 18l6-6-6-6M8 6l-6 6 6 6',
  target:    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  layers:    'M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  bulb:      'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z',
  chart:     'M3 3v18h18M7 14l4-4 3 3 5-6',
  mail:      'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  chat:      'M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 12.5 3 8.5 8.5 0 0 1 21 11.5z',
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 11.4a4 4 0 1 1-7.9 1.2 4 4 0 0 1 7.9-1.2zM17.5 6.5h.01',
  clock:     'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  camera:    'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
};

function injectSprite() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  svg.innerHTML = Object.entries(ICONS)
    .map(([id, d]) => `<symbol id="i-${id}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join('');
  document.body.prepend(svg);
}

/* ──────────────────────────────────────────
   1. BAŞLATICI
────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  injectSprite();
  injectLoader();
  injectScrollProgress();
  injectPageTransition();
  initNav();
  initReveal();
  initCounters();
  initHero();
  initMagneticButtons();
  initTabs('#svc');
  initPlanner();
  initTilt();
  initReel();
  initLightbox();
  initFilter();
  initCaseTabs();
  initFaq();
  initContactForm();
  initSubnavSpy();
  initSvcVisualHover();
  initBentoWorkspace();
  initCommandPalette();
  initAntigravityCanvas();

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
});

/* ──────────────────────────────────────────
   3. LOADING SCREEN
────────────────────────────────────────── */
function injectLoader() {
  if (REDUCE) return;
  const alreadySeen = sessionStorage.getItem('pey-loaded');
  if (alreadySeen) return;

  const loader = document.createElement('div');
  loader.className = 'loader';
  loader.setAttribute('aria-hidden', 'true');
  loader.innerHTML = `
    <div class="loader-logo">
      <img src="assets/logo-nav.png" alt="Pey Medya">
    </div>
    <div class="loader-bar"><div class="loader-bar-fill"></div></div>
    <div class="loader-text">Kadraja hazırlanıyor&hellip;</div>
    <div class="loader-rec"><span class="rec-dot"></span>REC</div>
  `;
  document.body.prepend(loader);

  setTimeout(() => {
    loader.classList.add('is-done');
    sessionStorage.setItem('pey-loaded', '1');
    setTimeout(() => loader.remove(), 500);
  }, 1000);
}

/* ──────────────────────────────────────────
   4. SCROLL PROGRESS BAR
────────────────────────────────────────── */
function injectScrollProgress() {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.innerHTML = '<div class="scroll-progress-fill" id="scrollFill"></div>';
  document.body.prepend(bar);

  const fill = bar.querySelector('.scroll-progress-fill');
  function update() {
    const d = document.documentElement;
    const max = d.scrollHeight - d.clientHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    fill.style.width = Math.min(100, pct) + '%';
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ──────────────────────────────────────────
   5. SAYFA GEÇİŞİ
────────────────────────────────────────── */
function injectPageTransition() {
  if (REDUCE) return;

  const overlay = document.createElement('div');
  overlay.className = 'page-transition';
  document.body.appendChild(overlay);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      overlay.style.opacity = '0';
    });
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') ||
        href.startsWith('http') || link.target === '_blank') return;

    e.preventDefault();
    overlay.style.transition = 'opacity .32s cubic-bezier(.4,0,1,1)';
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'all';

    setTimeout(() => {
      window.location.href = href;
    }, 340);
  });
}

/* ──────────────────────────────────────────
   6. NAVİGASYON
────────────────────────────────────────── */
function initNav() {
  const nav = $('#siteNav'), toggle = $('#navToggle'), menu = $('#navMenu');

  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (!toggle || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    document.body.style.overflow = open ? 'hidden' : '';
  };

  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', e => {
    if (!menu.classList.contains('is-open')) return;
    if (!menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });
  window.matchMedia('(min-width: 921px)').addEventListener('change', () => setOpen(false));
}

/* ──────────────────────────────────────────
   7. GELİŞMİŞ REVEAL SİSTEMİ
────────────────────────────────────────── */
function initReveal() {
  const allReveal = $$('.reveal, .reveal-left, .reveal-right, .reveal-scale');
  if (!allReveal.length) return;

  if (REDUCE || !('IntersectionObserver' in window)) {
    allReveal.forEach(e => e.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.04, rootMargin: '0px 0px 56px 0px' });

  allReveal.forEach(e => io.observe(e));
}

/* ──────────────────────────────────────────
   8. SAYAÇLAR
────────────────────────────────────────── */
function initCounters() {
  const els = $$('[data-count]');
  if (!els.length || REDUCE || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target;
      const end = parseFloat(el.dataset.count);
      const dur = 700;
      const t0 = performance.now();

      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        const e = 1 - Math.pow(1 - p, 5);
        el.textContent = end >= 100 ? Math.round(end * e) : (end * e).toFixed(end % 1 ? 1 : 0);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.4 });

  els.forEach(el => { el.textContent = '0'; io.observe(el); });
}

/* ──────────────────────────────────────────
   9. REC VİZÖR HERO
────────────────────────────────────────── */
function initHero() {
  const vf = $('#vf');
  if (!vf) return;

  const stage = $('#vfStage'), posters = $$('.poster', stage), modes = $$('.mode', vf);
  const af = $('#vfAf'), afTag = $('#vfAfTag'), cross = $('#vfCross');
  const coords = $('#vfCoords'), tc = $('#vfTimecode');
  const lower = $('#vfLower'), lNo = $('#vfLowerNo'), lTitle = $('#vfLowerTitle'), lText = $('#vfLowerText');
  const crossH = cross ? $('.h', cross) : null;
  const crossV = cross ? $('.v', cross) : null;
  const ring = cross ? $('.ring', cross) : null;
  const N = posters.length, DUR = 6500;

  let active = 0, auto = !REDUCE, hovering = false, inView = true, progress = 0;
  let huntTimers = [];

  function layout(animate) {
    posters.forEach((p, i) => { p.dataset.pos = String((i - active + N) % N); });
    modes.forEach((m, i) => {
      const on = i === active;
      m.classList.toggle('is-active', on);
      m.setAttribute('aria-selected', String(on));
      m.tabIndex = on ? 0 : -1;
      if (!on) m.style.setProperty('--p', 0);
    });
    if (lNo) lNo.textContent = String(active + 1).padStart(2, '0');
    if (lTitle && lText && modes[active]) {
      lTitle.textContent = modes[active].dataset.title;
      lText.textContent = modes[active].dataset.text;
    }
    if (animate && lower) {
      lower.classList.remove('is-swap');
      void lower.offsetWidth;
      lower.classList.add('is-swap');
    }
  }

  const setAF = (x, y) => { if (af) af.style.transform = `translate(${x}px, ${y}px)`; };
  const frontTarget = () => {
    const p = posters[active];
    if (!p) return { x: stage.clientWidth / 2, y: stage.clientHeight / 2 };
    return { x: p.offsetLeft + p.offsetWidth / 2, y: p.offsetTop + p.offsetHeight * 0.34 };
  };

  function hunt(t) {
    huntTimers.forEach(clearTimeout); huntTimers = [];
    if (!af) return;
    af.classList.remove('is-locked'); af.classList.add('is-hunting');
    if (afTag) afTag.textContent = 'AF …';
    const seq = REDUCE ? [[0, 0]] : [[52, -38], [-30, 28], [18, -14], [0, 0]];
    seq.forEach(([dx, dy], i) => huntTimers.push(setTimeout(() => {
      setAF(t.x + dx, t.y + dy);
      if (i === seq.length - 1) {
        af.classList.remove('is-hunting');
        af.classList.add('is-locked');
        if (afTag) afTag.textContent = 'AF · KİLİT';
      }
    }, 140 + i * 200)));
  }

  function goTo(i, byUser) {
    if (byUser) { auto = false; modes.forEach(m => m.style.setProperty('--p', 0)); }
    active = (i + N) % N; progress = 0;
    layout(true); hunt(frontTarget());
  }

  modes.forEach((m, i) => m.addEventListener('click', () => { if (i !== active) goTo(i, true); }));

  const modesWrap = $('.vf-modes', vf);
  if (modesWrap) {
    modesWrap.addEventListener('keydown', (e) => {
      const k = e.key; if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
      e.preventDefault();
      goTo(active + (k === 'ArrowRight' ? 1 : -1), true);
      modes[active].focus();
    });
  }

  posters.forEach((p, i) => p.addEventListener('click', (e) => {
    if (i !== active) { e.stopPropagation(); goTo(i, true); }
  }));

  if (stage) {
    stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    stage.addEventListener('pointerleave', () => { hovering = false; });
    stage.addEventListener('click', (e) => {
      if (e.target.closest('.lower-third')) return;
      const r = stage.getBoundingClientRect();
      hunt({ x: e.clientX - r.left, y: e.clientY - r.top });
      vf.classList.add('is-tap');
      setTimeout(() => vf.classList.remove('is-tap'), 300);
    });
  }

  let tx = 0, ty = 0, cx2 = 0, cy2 = 0, tpx = 0, tpy = 0, px = 0, py = 0, pointerOn = false;
  let vfRect = null, stageRect = null;
  const updateRects = () => {
    vfRect = vf.getBoundingClientRect();
    stageRect = stage ? stage.getBoundingClientRect() : vfRect;
  };

  if (!COARSE && !REDUCE && cross) {
    vf.addEventListener('pointerenter', updateRects, { passive: true });
    window.addEventListener('scroll', () => { if (pointerOn) vfRect = null; }, { passive: true });

    vf.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!vfRect) updateRects();
      const r = vfRect, sr = stageRect;
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!pointerOn) { pointerOn = true; cx2 = tx; cy2 = ty; vf.classList.add('is-pointer'); }
      tpx = -Math.max(-1, Math.min(1, (e.clientX - (sr.left + sr.width / 2)) / (sr.width / 2))) * 16;
      tpy = -Math.max(-1, Math.min(1, (e.clientY - (sr.top + sr.height / 2)) / (sr.height / 2))) * 12;
      if (coords) coords.textContent = `X ${(tx / r.width).toFixed(2)} · Y ${(ty / r.height).toFixed(2)}`;
      vf.classList.toggle('is-over-ui', !!e.target.closest('a, button, .poster:not([data-pos="0"])'));
    }, { passive: true });

    vf.addEventListener('pointerleave', () => {
      pointerOn = false; vf.classList.remove('is-pointer', 'is-over-ui');
      tpx = tpy = 0;
    });
  }

  const t0 = performance.now();
  let last = t0, lastTc = '', frameSkip = 0, rafId = 0;

  function loop(now) {
    if (!inView || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(now - last, 80); last = now;

    if (tc && ++frameSkip % 3 === 0) {
      const ms = now - t0;
      const f = Math.floor(ms / 40) % 25, s = Math.floor(ms / 1000) % 60;
      const m = Math.floor(ms / 60000) % 60, h = Math.floor(ms / 3600000);
      const code = [h, m, s, f].map(v => String(v).padStart(2, '0')).join(':');
      if (code !== lastTc) { tc.textContent = code; lastTc = code; }
    }

    if (auto && !hovering) {
      progress += dt;
      if (modes[active]) modes[active].style.setProperty('--p', Math.min(progress / DUR, 1).toFixed(3));
      if (progress >= DUR) goTo(active + 1, false);
    }

    if (pointerOn && crossH && crossV && ring) {
      cx2 += (tx - cx2) * 0.16; cy2 += (ty - cy2) * 0.16;
      crossH.style.transform = `translate3d(0, ${cy2.toFixed(1)}px, 0)`;
      crossV.style.transform = `translate3d(${cx2.toFixed(1)}px, 0, 0)`;
      ring.style.transform = `translate3d(${cx2.toFixed(1)}px, ${cy2.toFixed(1)}px, 0)`;
    }

    px += (tpx - px) * 0.07; py += (tpy - py) * 0.07;
    if (stage && (Math.abs(px - tpx) > 0.04 || Math.abs(py - tpy) > 0.04 || pointerOn)) {
      stage.style.setProperty('--px', px.toFixed(1) + 'px');
      stage.style.setProperty('--py', py.toFixed(1) + 'px');
    }

    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (!rafId && inView && !document.hidden) {
      last = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  startLoop();
  document.addEventListener('visibilitychange', startLoop);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView) startLoop();
    }, { threshold: 0.05 }).observe(vf);
  }

  window.addEventListener('resize', () => {
    vfRect = null;
    if (vf.classList.contains('is-live')) setAF(frontTarget().x, frontTarget().y);
  }, { passive: true });

  layout(false);
  setAF(stage ? stage.clientWidth / 2 : 300, stage ? stage.clientHeight / 2 : 240);
  const boot = () => { vf.classList.add('is-live'); layout(false); hunt(frontTarget()); };
  if (REDUCE) boot(); else setTimeout(boot, 650);
}

/* ──────────────────────────────────────────
   10. MAGNETİK BUTONLAR (Reflow-free)
────────────────────────────────────────── */
function initMagneticButtons() {
  if (COARSE || REDUCE) return;

  $$('.btn--primary, .btn--light, [data-magnetic]').forEach(btn => {
    if (btn.closest('.nav-menu')) return;
    let rect = null;

    btn.addEventListener('mouseenter', () => {
      rect = btn.getBoundingClientRect();
    }, { passive: true });

    btn.addEventListener('mousemove', (e) => {
      if (!rect) rect = btn.getBoundingClientRect();
      const mx = e.clientX - rect.left - rect.width / 2;
      const my = e.clientY - rect.top - rect.height / 2;
      const strength = 0.20;
      btn.style.transform = `translate3d(${(mx * strength).toFixed(1)}px, ${(my * strength - 2).toFixed(1)}px, 0)`;
    }, { passive: true });

    btn.addEventListener('mouseleave', () => {
      rect = null;
      btn.style.transform = '';
    });
  });
}

/* ──────────────────────────────────────────
   11. SEKMELER (Hizmetler)
────────────────────────────────────────── */
function initTabs(sel) {
  const root = $(sel); if (!root) return;
  const tabs = $$('[role="tab"]', root), panels = $$('[role="tabpanel"]', root);

  function select(i, focus) {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
    if (focus) tabs[i].focus();
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length; let to = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = (i + 1) % n;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = (i - 1 + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to !== null) { e.preventDefault(); select(to, true); }
    });
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-goto-svc]');
    if (!trigger) return;
    const idx = parseInt(trigger.dataset.gotoSvc, 10);
    if (!isNaN(idx) && tabs[idx]) {
      select(idx, false);
      root.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
    }
  });
}

/* ──────────────────────────────────────────
   12. PROJE PLANLAYICI (Resend Studio Editörü)
────────────────────────────────────────── */
function trJoin(arr) {
  return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' ve ' + arr[arr.length - 1];
}

function initPlanner() {
  const svcWrap = $('#plService'), goalWrap = $('#plGoal');
  if (!svcWrap || !goalWrap) return;
  const list = $('#plList'), text = $('#plText');
  const subjectEl = $('#plSubject');
  const simTime = $('#plSimTime'), simTeam = $('#plSimTeam'), simFormat = $('#plSimFormat');
  const formBtn = $('#plForm'), mailBtn = $('#plMail'), instaBtn = $('#plInsta');
  const chosen = new Set(); let goal = '';

  function render() {
    const sv = [...chosen];
    if (list) {
      list.innerHTML = sv.length
        ? [...sv, ...(goal ? ['Hedef: ' + goal] : [])].map(v => `<li>${v}</li>`).join('')
        : '<li class="empty">Henüz hizmet seçmediniz</li>';
    }

    if (subjectEl) {
      subjectEl.textContent = sv.length
        ? `${sv.length} Hizmet · ${goal || '360° Büyüme Planı'}`
        : 'Yeni 360° Proje Briefi';
    }

    if (simTime) {
      simTime.textContent = !sv.length ? 'Aynı Gün Plan' : sv.length >= 4 ? '360° Tam Kapsam' : `${sv.length * 3 + 4} İş Günü Kurulum`;
    }
    if (simTeam) {
      simTeam.textContent = !sv.length ? 'Strateji Ekibi' : `${Math.min(6, sv.length + 1)} Uzman Kadro`;
    }
    if (simFormat) {
      simFormat.textContent = goal || (sv.length ? 'Özel Yol Haritası' : 'Ücretsiz Analiz');
    }

    let msg;
    if (!sv.length) msg = 'Soldan ihtiyacınız olan hizmetleri ve hedefinizi seçin; brief metniniz burada canlı olarak oluşsun.';
    else msg = `Merhaba Pey Medya, ${goal ? goal.toLocaleLowerCase('tr') + ' hedefiyle ' : ''}${trJoin(sv)} konusunda destek almak istiyorum. Detayları konuşabilir miyiz?`;
    if (text) text.textContent = msg;

    const q = new URLSearchParams();
    if (sv.length) q.set('hizmet', sv.join('|'));
    if (goal) q.set('hedef', goal);
    if (formBtn) formBtn.href = 'iletisim.html' + (q.toString() ? '?' + q.toString() : '');
    if (mailBtn) mailBtn.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Pey Medya — Proje Talebi')}&body=${encodeURIComponent(msg)}`;
  }

  if (instaBtn) {
    instaBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      const msg = text ? text.textContent : '';
      try { await navigator.clipboard.writeText(msg); } catch {}
      instaBtn.textContent = 'Kopyalandı! Instagram Açılıyor...';
      setTimeout(() => {
        instaBtn.innerHTML = 'Instagram DM\'den İlet <svg class="ico ico-go"><use href="#i-arrow"/></svg>';
      }, 2200);
      window.open(INSTA_URL, '_blank', 'noopener');
    });
  }

  $$('.chip', svcWrap).forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    c.setAttribute('aria-pressed', String(on));
    on ? chosen.add(c.dataset.v) : chosen.delete(c.dataset.v);
    render();
  }));

  const goals = $$('.chip', goalWrap);
  goals.forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    goals.forEach(g => g.setAttribute('aria-pressed', 'false'));
    c.setAttribute('aria-pressed', String(on));
    goal = on ? c.dataset.v : '';
    render();
  }));

  render();
}

/* ──────────────────────────────────────────
   13. 3D EĞİM (Tilt — Reflow-free)
────────────────────────────────────────── */
function initTilt() {
  if (COARSE || REDUCE) return;

  $$('[data-tilt]').forEach(el => {
    const zone = el.parentElement || el;
    const card = $('.tilt-card', el) || el;
    let rect = null;

    zone.addEventListener('pointerenter', () => {
      rect = el.getBoundingClientRect();
      el.style.transition = '';
    }, { passive: true });

    zone.addEventListener('pointermove', (e) => {
      if (!rect) rect = el.getBoundingClientRect();
      const mx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const my = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const cx2 = Math.max(-1.1, Math.min(1.1, mx));
      const cy2 = Math.max(-1.1, Math.min(1.1, my));
      el.style.transform = `perspective(1000px) rotateY(${(cx2 * 6.5).toFixed(2)}deg) rotateX(${(-cy2 * 6.5).toFixed(2)}deg)`;
      card.style.setProperty('--gx', (50 + cx2 * 40).toFixed(1) + '%');
      card.style.setProperty('--gy', (50 + cy2 * 40).toFixed(1) + '%');
    }, { passive: true });

    zone.addEventListener('pointerleave', () => {
      rect = null;
      el.style.transform = '';
      el.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)';
      setTimeout(() => { el.style.transition = ''; }, 600);
    });
  });
}

/* ──────────────────────────────────────────
   14. PORTFOLYO ŞERİDİ (Drag-scroll)
────────────────────────────────────────── */
function initReel() {
  $$('#reel, .reel').forEach(reel => {
    let down = false, startX = 0, startL = 0, moved = false;

    reel.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startL = reel.scrollLeft;
      reel.setPointerCapture(e.pointerId);
    });

    reel.addEventListener('pointermove', (e) => {
      if (!down || e.pointerType !== 'mouse') return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) { moved = true; reel.classList.add('is-drag'); }
      if (moved) reel.scrollLeft = startL - dx;
    });

    reel.addEventListener('pointerup', () => {
      if (down) {
        down = false;
        setTimeout(() => reel.classList.remove('is-drag'), 50);
      }
    });

    reel.addEventListener('click', (e) => {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
    }, true);
  });
}

/* ──────────────────────────────────────────
   15. LIGHTBOX
────────────────────────────────────────── */
function initLightbox() {
  if (!$('[data-lb]')) return;

  const lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Görsel görüntüleyici');
  lb.innerHTML = `
    <span class="lb-count" aria-hidden="true"></span>
    <button class="lb-btn lb-close" aria-label="Kapat"><svg class="ico"><use href="#i-x"/></svg></button>
    <button class="lb-btn lb-prev" aria-label="Önceki"><svg class="ico"><use href="#i-left"/></svg></button>
    <button class="lb-btn lb-next" aria-label="Sonraki"><svg class="ico"><use href="#i-right"/></svg></button>
    <figure class="lb-fig">
      <img class="lb-img" alt="">
      <figcaption class="lb-cap"><b></b><span></span></figcaption>
    </figure>
  `;
  document.body.appendChild(lb);

  const img = $('.lb-img', lb), tt = $('.lb-cap b', lb), tx = $('.lb-cap span', lb);
  const cnt = $('.lb-count', lb), closeBtn = $('.lb-close', lb);
  const prev = $('.lb-prev', lb), next = $('.lb-next', lb);
  let items = [], idx = 0, lastFocus = null;

  const collect = () => $$('[data-lb]').filter(el => !el.classList.contains('is-hidden') && !el.classList.contains('is-filtered-out'));

  function show(i) {
    idx = (i + items.length) % items.length;
    const d = items[idx].dataset;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    img.src = d.src;
    img.alt = (d.title || '') + ' — Pey Medya';
    tt.textContent = d.title || '';
    tx.textContent = d.text || '';
    cnt.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;

    [-1, 1].forEach(o => {
      const n = items[(idx + o + items.length) % items.length];
      if (n?.dataset?.src) { const im = new Image(); im.src = n.dataset.src; }
    });
  }

  function open(el) {
    items = collect();
    idx = Math.max(0, items.indexOf(el));
    lastFocus = document.activeElement;
    show(idx);
    lb.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function close() {
    lb.classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-lb]');
    if (el) open(el);
  });

  closeBtn.addEventListener('click', close);
  prev.addEventListener('click', () => show(idx - 1));
  next.addEventListener('click', () => show(idx + 1));

  lb.addEventListener('click', (e) => {
    if (e.target === lb || e.target.classList.contains('lb-fig')) close();
  });

  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'Tab') {
      const f = [closeBtn, prev, next];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  let sx = 0;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });
}

/* ──────────────────────────────────────────
   16. FİLTRE & ANTIGRAVITY SEKTÖR SEÇİCİ
────────────────────────────────────────── */
function initFilter() {
  const bar = $('#filterBar'), gal = $('#gallery');
  if (!bar || !gal) return;
  const btns = $$('[data-filter]', bar);

  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => {
      const on = x === b;
      x.setAttribute('aria-pressed', String(on));
      x.classList.toggle('is-active', on);
    });
    const f = b.dataset.filter;

    $$('.work', gal).forEach((w, idx) => {
      const show = f === 'all' || w.dataset.cat === f;
      if (show) {
        w.classList.remove('is-hidden');
        w.style.transitionDelay = `${idx * 35}ms`;
        requestAnimationFrame(() => {
          w.classList.remove('is-in');
          void w.offsetWidth;
          w.classList.add('is-in');
        });
      } else {
        w.classList.add('is-hidden');
      }
    });
  }));
}

function initCaseTabs() {
  const wrap = $('#caseTabs');
  if (!wrap) return;
  const btns = $$('[data-case]', wrap);
  const cards = $$('.ref-card[data-sector]');
  if (!cards.length) return;

  const insight = $('#caseInsight');
  const insBadge = $('#caseInsightBadge');
  const insText = $('#caseInsightText');
  const insMeta = $('#caseInsightMeta');

  const INSIGHTS = {
    all: {
      badge: 'TÜM SEKTÖRLER · 360° ETKİ',
      text: '<strong>Kanıtlanmış Büyüme Mimarisi:</strong> E-ticaret, güzellik, otomotiv ve gastronomide 347.000+ toplam takipçi erişimi ve yüksek dönüşümlü reklam yönetimi.',
      meta: '347B+ Toplam Erişim'
    },
    eticaret: {
      badge: 'E-TİCARET & PERAKENDE',
      text: '<strong>Satış Odaklı Kreatif & Dönüşüm:</strong> Katalog reklamları, Pixel/CAPI dönüşüm hunisi ve dikkat çekici ürün prodüksiyonu ile sepet oranlarını büyütüyoruz.',
      meta: '280B+ Aktif Kitle'
    },
    guzellik: {
      badge: 'GÜZELLİK & BAKIM MERKEZLERİ',
      text: '<strong>Randevu & Prestij Odaklı Dil:</strong> Estetik kurumsal kimlik, uygulama Reels çekimleri ve bölgesel potansiyel müşteri reklamlarıyla doluluk sağlıyoruz.',
      meta: '24.9B+ Takipçi Güveni'
    },
    otomotiv: {
      badge: 'OTOMOTİV & ARAÇ KORUMA',
      text: '<strong>Detay & Güven Gösteren Prodüksiyon:</strong> 4K uygulama videoları ve doğrudan araç sahiplerini hedefleyen Meta dönüşüm kampanyaları yürütüyoruz.',
      meta: '31.2B+ Sektörel Erişim'
    },
    gastronomi: {
      badge: 'GASTRONOMİ & MEKÂN',
      text: '<strong>İştah Açan Sinematik Kadraj:</strong> Lezzet odaklı yakın plan 4K Reels prodüksiyonları ve lokasyon bazlı reklamlarla mekân trafiğini artırıyoruz.',
      meta: '11.2B+ Yerel Topluluk'
    }
  };

  btns.forEach(btn => btn.addEventListener('click', () => {
    btns.forEach(b => b.classList.toggle('is-active', b === btn));
    const sector = btn.dataset.case;

    if (insight && INSIGHTS[sector]) {
      insight.classList.add('is-switching');
      setTimeout(() => {
        if (insBadge) insBadge.textContent = INSIGHTS[sector].badge;
        if (insText) insText.innerHTML = INSIGHTS[sector].text;
        if (insMeta) insMeta.textContent = INSIGHTS[sector].meta;
        insight.classList.remove('is-switching');
      }, 140);
    }

    let visibleIdx = 0;
    cards.forEach(c => {
      const match = sector === 'all' || (c.dataset.sector || '').includes(sector);
      if (match) {
        c.classList.remove('is-filtered-out', 'is-filtering-in');
        c.style.animationDelay = `${visibleIdx * 55}ms`;
        visibleIdx++;
        requestAnimationFrame(() => c.classList.add('is-filtering-in'));
      } else {
        c.classList.remove('is-filtering-in');
        c.classList.add('is-filtered-out');
      }
    });
  }));
}

/* ──────────────────────────────────────────
   17. SSS
────────────────────────────────────────── */
function initFaq() {
  const items = $$('.faq-item');
  if (!items.length) return;

  items.forEach(it => {
    const btn = $('.faq-q', it);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isOpen = it.classList.contains('is-open');
      items.forEach(o => {
        o.classList.remove('is-open');
        const q = $('.faq-q', o);
        if (q) q.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        it.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* ──────────────────────────────────────────
   18. İLETİŞİM FORMU
────────────────────────────────────────── */
function initContactForm() {
  const form = $('#briefForm');
  if (!form) return;

  const chips = $$('#fServices .chip');
  const q = new URLSearchParams(location.search);

  (q.get('hizmet') || '').split('|').filter(Boolean).forEach(v => {
    const c = chips.find(x => x.dataset.v?.toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr'));
    if (c) c.setAttribute('aria-pressed', 'true');
  });

  const fMsg = $('#fMsg');
  if (q.get('hedef') && fMsg) fMsg.value = `Ana hedefim: ${q.get('hedef').toLocaleLowerCase('tr')}. `;

  chips.forEach(c => c.addEventListener('click', () => {
    c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
  }));

  const val = {
    fName:    v => v.trim().length >= 2,
    fContact: v => v.trim().length >= 3,
    fMsg:     v => v.trim().length >= 5,
  };

  const fields = Object.keys(val).map(id => $('#' + id)).filter(Boolean);
  fields.forEach(f => f.addEventListener('input', () => {
    f.closest('.field')?.classList.remove('has-error');
  }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstBad = null;
    fields.forEach(f => {
      const ok = val[f.id] ? val[f.id](f.value) : true;
      f.closest('.field')?.classList.toggle('has-error', !ok);
      if (!ok && !firstBad) firstBad = f;
    });
    if (firstBad) { firstBad.focus(); return; }

    const services = chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.v);
    const company = ($('#fCompany')?.value || '').trim();
    const contact = ($('#fContact')?.value || '').trim();
    const name = ($('#fName')?.value || '').trim();
    const msg = (fMsg?.value || '').trim();

    const lines = [
      'Merhaba Pey Medya,', '',
      `Ad Soyad: ${name}`,
      company ? `Marka / Şirket: ${company}` : null,
      contact ? `İletişim Bilgisi: ${contact}` : null,
      services.length ? `İlgilendiğim Hizmetler: ${services.join(', ')}` : null,
      '', `Hedefim / Mesajım: ${msg}`,
    ].filter(l => l !== null);
    const body = lines.join('\n');

    const mail = $('#doneMail');
    if (mail) mail.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Proje Talebi — ' + name)}&body=${encodeURIComponent(body)}`;

    const insta = $('#doneInsta');
    if (insta) {
      insta.onclick = async (ev) => {
        ev.preventDefault();
        try { await navigator.clipboard.writeText(body); } catch {}
        insta.textContent = 'Kopyalandı! Instagram Açılıyor...';
        setTimeout(() => {
          insta.innerHTML = 'Instagram DM\'den İlet <svg class="ico ico-go"><use href="#i-arrow"/></svg>';
        }, 2200);
        window.open(INSTA_URL, '_blank', 'noopener');
      };
    }

    form.classList.add('is-done');
    form.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
  });

  const edit = $('#formEdit');
  if (edit) edit.addEventListener('click', () => form.classList.remove('is-done'));
}

/* ──────────────────────────────────────────
   19. ALT MENÜ TAKİBİ (Hizmetler sayfası)
────────────────────────────────────────── */
function initSubnavSpy() {
  const sub = $('#subnav');
  if (!sub || !('IntersectionObserver' in window)) return;

  const links = $$('a', sub);
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const inner = $('.subnav-inner', sub);

  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(l => l.classList.remove('is-active'));
      const a = map.get(en.target.id);
      if (!a) return;
      a.classList.add('is-active');
      if (inner) {
        inner.scrollTo({ left: a.offsetLeft - inner.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });

  $$('[data-spy]').forEach(s => io.observe(s));
}

/* ──────────────────────────────────────────
   20. EVRENSEL KART SPOTLIGHT (Reflow-free)
────────────────────────────────────────── */
function initSvcVisualHover() {
  if (COARSE) return;

  const cards = $$('.svc-visual, .bento-card, .matrix-card, .ref-card, .pillar, .channel, .step, .info-card');
  cards.forEach(vis => {
    let rect = null;
    vis.addEventListener('mouseenter', () => {
      rect = vis.getBoundingClientRect();
    }, { passive: true });

    vis.addEventListener('mousemove', (e) => {
      if (!rect) rect = vis.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(1);
      const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(1);
      vis.style.setProperty('--mx', x + '%');
      vis.style.setProperty('--my', y + '%');
    }, { passive: true });

    vis.addEventListener('mouseleave', () => {
      rect = null;
    }, { passive: true });
  });

  window.addEventListener('scroll', () => {
    // Scroll sonrası yeniden hesaplama için önbelleği sıfırla
  }, { passive: true });
}

/* ──────────────────────────────────────────
   20b. ANTİGRAVİTY TARZI ETKİLEŞİMLİ IŞILTI TUVALİ
        (GPU Hızlandırmalı Parçacık & Soft Fare Aurası)
────────────────────────────────────────── */
function initAntigravityCanvas() {
  if (REDUCE) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'ag-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let w = window.innerWidth;
  let h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Marka renk paleti (Royal Cobalt, Sky Blue, Champagne Gold)
  const PALETTE = [
    [34, 70, 245],   // Royal Bright
    [91, 142, 255],  // Sky Blue
    [61, 107, 255],  // Electric Blue
    [203, 184, 157], // Champagne
    [224, 201, 160]  // Gold
  ];

  const COUNT = COARSE ? 18 : 38;
  const particles = Array.from({ length: COUNT }, (_, i) => {
    const rgb = PALETTE[i % PALETTE.length];
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.15 - Math.random() * 0.32, // Antigravity yukarı doğru hafif süzülme
      rvx: 0,
      rvy: 0,
      r: 1.6 + Math.random() * 2.6,
      alpha: 0.18 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025,
      isStar: i % 3 === 0, // Her 3 parçacıktan biri 4 köşeli ışıltı yıldızı (✦)
      rgb
    };
  });

  let mx = w * 0.5, my = h * 0.35;
  let tmx = mx, tmy = my;
  let pmx = mx, pmy = my;
  let mvx = 0, mvy = 0;
  let pointerActive = false;
  let lastScrollY = window.scrollY;

  if (!COARSE) {
    window.addEventListener('mousemove', (e) => {
      tmx = e.clientX;
      tmy = e.clientY;
      mvx = (tmx - pmx) * 0.12;
      mvy = (tmy - pmy) * 0.12;
      pmx = tmx;
      pmy = tmy;
      pointerActive = true;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      pointerActive = false;
    });
  }

  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    const dy = sy - lastScrollY;
    lastScrollY = sy;
    if (Math.abs(dy) < 120) {
      for (let i = 0; i < particles.length; i++) {
        particles[i].rvy -= dy * 0.012;
      }
    }
  }, { passive: true });

  function drawStar(cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a1 = (i * Math.PI) / 2;
      const a2 = a1 + Math.PI / 4;
      const x1 = cx + Math.cos(a1) * outerR;
      const y1 = cy + Math.sin(a1) * outerR;
      const x2 = cx + Math.cos(a2) * innerR;
      const y2 = cy + Math.sin(a2) * innerR;
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();
  }

  let rafId = 0;
  function renderFrame() {
    if (document.hidden) {
      rafId = 0;
      return;
    }

    ctx.clearRect(0, 0, w, h);

    // 1) Fareyi takip eden yumuşak (soft) Antigravity ışık aurası
    if (!COARSE && pointerActive) {
      mx += (tmx - mx) * 0.085;
      my += (tmy - my) * 0.085;

      const grad = ctx.createRadialGradient(mx, my, 0, mx, my, 340);
      grad.addColorStop(0, 'rgba(34, 70, 245, 0.065)');
      grad.addColorStop(0.45, 'rgba(203, 184, 157, 0.04)');
      grad.addColorStop(1, 'rgba(34, 70, 245, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, 340, 0, Math.PI * 2);
      ctx.fill();
    }

    mvx *= 0.9;
    mvy *= 0.9;

    // 2) Etkileşimli ışıltılar ve ağırlıksız parçacıklar
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += p.speed;

      let boost = 0;
      if (!COARSE && pointerActive) {
        const dx = p.x - mx;
        const dy = p.y - my;
        const distSq = dx * dx + dy * dy;
        const maxDist = 210;
        if (distSq < maxDist * maxDist && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const f = (1 - dist / maxDist);
          boost = f * 0.42;
          // Fare hareketiyle birlikte yumuşak sürüklenme + hafif itme
          p.rvx += (mvx * 0.045 + (dx / dist) * 0.06) * f;
          p.rvy += (mvy * 0.045 + (dy / dist) * 0.06) * f;
        }
      }

      p.rvx *= 0.93;
      p.rvy *= 0.93;
      p.x += p.vx + p.rvx;
      p.y += p.vy + p.rvy;

      // Ekran sınırlarından yumuşak geçiş (wrap-around)
      if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
      else if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20;
      else if (p.x > w + 20) p.x = -20;

      const twinkle = 0.65 + 0.35 * Math.sin(p.phase);
      const a = Math.min(0.85, p.alpha * twinkle + boost);
      const [r, g, b] = p.rgb;

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
      const curR = p.r * (1 + boost * 0.85);

      if (p.isStar) {
        drawStar(p.x, p.y, curR * 2.1, curR * 0.55);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function startCanvas() {
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  startCanvas();
  document.addEventListener('visibilitychange', startCanvas);
}

/* ──────────────────────────────────────────
   21. LINEAR BENTO & CANLI ANALİTİK SİMÜLATÖRÜ
────────────────────────────────────────── */
function initBentoWorkspace() {
  // 1) Linear Üst Sekme Seçici (Bento kart vurgusu)
  const pills = $$('[data-bento-focus]');
  const cards = $$('.bento-card[data-bento-id]');
  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.toggle('is-active', p === pill));
      const target = pill.dataset.bentoFocus;
      cards.forEach(c => {
        if (target === 'all') {
          c.classList.remove('is-highlighted');
        } else {
          const match = c.dataset.bentoId === target;
          c.classList.toggle('is-highlighted', match);
          if (match) {
            c.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'nearest' });
          }
        }
      });
    });
  });

  // 2) Canlı Reklam Performansı (reklam-yonetimi.jpg verileriyle)
  const DATA = {
    '7d': {
      imp: '94.2K', impDelta: '↑ %19',
      clk: '6.8K',  clkDelta: '↑ %22',
      cnv: '340',   cnvDelta: '↑ %29',
      line: 'M 0 92 C 55 86, 95 64, 150 68 C 205 72, 245 42, 300 46 C 355 50, 400 22, 460 16',
      area: 'M 0 92 C 55 86, 95 64, 150 68 C 205 72, 245 42, 300 46 C 355 50, 400 22, 460 16 L 460 115 L 0 115 Z',
      dot1Y: 46, dot2Y: 16,
      bars: [44, 26, 20, 10]
    },
    '30d': {
      imp: '352.4K', impDelta: '↑ %32',
      clk: '24.1K',  clkDelta: '↑ %28',
      cnv: '1.2K',   cnvDelta: '↑ %41',
      line: 'M 0 98 C 55 82, 95 54, 150 64 C 205 74, 245 34, 300 40 C 355 46, 400 18, 460 10',
      area: 'M 0 98 C 55 82, 95 54, 150 64 C 205 74, 245 34, 300 40 C 355 46, 400 18, 460 10 L 460 115 L 0 115 Z',
      dot1Y: 40, dot2Y: 10,
      bars: [42, 28, 18, 12]
    },
    '90d': {
      imp: '1.14M', impDelta: '↑ %54',
      clk: '78.6K', clkDelta: '↑ %47',
      cnv: '4.1K',  cnvDelta: '↑ %63',
      line: 'M 0 102 C 55 88, 95 70, 150 56 C 205 42, 245 38, 300 24 C 355 16, 400 12, 460 6',
      area: 'M 0 102 C 55 88, 95 70, 150 56 C 205 42, 245 38, 300 24 C 355 16, 400 12, 460 6 L 460 115 L 0 115 Z',
      dot1Y: 24, dot2Y: 6,
      bars: [46, 27, 17, 10]
    }
  };

  const rangeBtns = $$('[data-range]');
  if (rangeBtns.length) {
    const kpiImp = $('#kpiImp'), kpiImpD = $('#kpiImpD');
    const kpiClk = $('#kpiClk'), kpiClkD = $('#kpiClkD');
    const kpiCnv = $('#kpiCnv'), kpiCnvD = $('#kpiCnvD');
    const svgLine = $('#chartLine'), svgArea = $('#chartArea');
    const dot1 = $('#chartDot1'), dot2 = $('#chartDot2');
    const chFills = $$('[data-ch-fill]');
    const chVals = $$('[data-ch-val]');

    rangeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        rangeBtns.forEach(b => b.classList.toggle('is-active', b === btn));
        const d = DATA[btn.dataset.range];
        if (!d) return;
        if (kpiImp) kpiImp.textContent = d.imp;
        if (kpiImpD) kpiImpD.textContent = d.impDelta;
        if (kpiClk) kpiClk.textContent = d.clk;
        if (kpiClkD) kpiClkD.textContent = d.clkDelta;
        if (kpiCnv) kpiCnv.textContent = d.cnv;
        if (kpiCnvD) kpiCnvD.textContent = d.cnvDelta;
        if (svgLine) svgLine.setAttribute('d', d.line);
        if (svgArea) svgArea.setAttribute('d', d.area);
        if (dot1) dot1.setAttribute('cy', String(d.dot1Y));
        if (dot2) dot2.setAttribute('cy', String(d.dot2Y));
        d.bars.forEach((pct, idx) => {
          if (chFills[idx]) chFills[idx].style.width = pct + '%';
          if (chVals[idx]) chVals[idx].textContent = '%' + pct;
        });
      });
    });
  }

  // 3) Linear Pulse Aksiyon Maddeleri (Tıklanabilir görevler)
  $$('.pulse-task').forEach(task => {
    task.addEventListener('click', () => {
      const done = task.classList.toggle('is-done');
      task.setAttribute('aria-pressed', String(done));
    });
  });

  // 4) Linear Kilometre Taşı (Milestone) satır etkileşimi
  const msRows = $$('.ms-row');
  msRows.forEach(row => {
    row.addEventListener('click', () => {
      msRows.forEach(r => r.classList.toggle('is-active', r === row));
    });
  });
}

/* ──────────────────────────────────────────
   22. RAYCAST TARZI ⌘K KOMUT MERKEZİ
────────────────────────────────────────── */
function initCommandPalette() {
  const ITEMS = [
    {
      id: 'act-brief',
      cat: 'action',
      code: '⌘B',
      title: 'Hızlı Proje Briefi Oluştur',
      type: 'Aksiyon',
      badge: 'CANLI STÜDYO',
      desc: '30 saniyede ihtiyacınız olan hizmetleri seçip hazır proje briefi oluşturun.',
      meta: [['Süre', '30 Saniye'], ['Kanal', 'Form / DM / Mail'], ['Ücret', 'Ücretsiz Ön Görüşme']],
      run: () => {
        const el = $('#planlayici');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        else window.location.href = 'iletisim.html';
      }
    },
    {
      id: 'svc-prod',
      cat: 'service',
      code: '01',
      title: 'Prodüksiyon & 4K Çekim',
      type: 'Hizmet',
      badge: 'STÜDYO ÜRETİMİ',
      desc: 'Fikri kadraja alıyoruz: 4K ürün ve mekân çekimi, Reels prodüksiyonu, tanıtım filmi ve kurgu.',
      meta: [['Kalite', '4K UHD · 25/60 FPS'], ['Çıktı', 'Reels & Tanıtım Filmi'], ['Ekip', 'Tam Kadro Set']],
      run: () => { window.location.href = 'hizmetler.html#produksiyon'; }
    },
    {
      id: 'svc-social',
      cat: 'service',
      code: '02',
      title: 'Sosyal Medya Yönetimi',
      type: 'Hizmet',
      badge: 'İÇERİK & TOPLULUK',
      desc: 'Aylık içerik planlaması, özgün görsel şablonlar, Reels senaryoları ve düzenli raporlama.',
      meta: [['Planlama', 'Aylık İçerik Takvimi'], ['Tasarım', 'Kurumsal Şablon Dili'], ['Rapor', 'Aylık Büyüme Analizi']],
      run: () => { window.location.href = 'hizmetler.html#sosyal'; }
    },
    {
      id: 'svc-ads',
      cat: 'service',
      code: '03',
      title: 'Meta & Google Reklam Yönetimi',
      type: 'Hizmet',
      badge: 'PERFORMANS & DÖNÜŞÜM',
      desc: 'Doğru hedefleme, Pixel/CAPI kurulumu ve satış hunisi (funnel) ile bütçenizi büyümeye dönüştürün.',
      meta: [['Platform', 'Meta Ads & Google Ads'], ['Altyapı', 'Pixel + CAPI Funnel'], ['Optimizasyon', 'Dönüşüm Takibi']],
      run: () => { window.location.href = 'hizmetler.html#reklam'; }
    },
    {
      id: 'svc-design',
      cat: 'service',
      code: '04',
      title: 'Grafik Tasarım & Kurumsal Kimlik',
      type: 'Hizmet',
      badge: 'MARKA HAFIZASI',
      desc: 'Logo, kurumsal kimlik rehberi, tipografi, ambalaj ve sosyal medya görsel sistemleri.',
      meta: [['Teslimat', 'Vektörel Marka Kitapçığı'], ['Kapsam', 'Logo, Katalog, Dijital'], ['Dil', 'Özgün & Hatırlanır']],
      run: () => { window.location.href = 'hizmetler.html#tasarim'; }
    },
    {
      id: 'svc-web',
      cat: 'service',
      code: '05',
      title: 'Web Site & Dijital Vitrin',
      type: 'Hizmet',
      badge: 'WEB MİMARİSİ',
      desc: 'Hızlı, mobil uyumlu, SEO altyapısı hazır modern kurumsal web siteleri ve e-ticaret.',
      meta: [['Performans', 'Yüksek Hız & Mobil Uyum'], ['Altyapı', 'Teknik SEO & SSL'], ['Yönetim', 'Kolay İçerik Paneli']],
      run: () => { window.location.href = 'hizmetler.html#web'; }
    },
    {
      id: 'svc-dev',
      cat: 'service',
      code: '06',
      title: 'Özel Yazılım Çözümleri',
      type: 'Hizmet',
      badge: 'ÖZEL GELİŞTİRME',
      desc: 'İş süreçlerinize özel web panelleri, otomasyon araçları ve üçüncü parti API entegrasyonları.',
      meta: [['Mimari', 'Ölçeklenebilir & Güvenli'], ['Entegrasyon', 'REST API / Otomasyon'], ['Destek', 'Sürekli Bakım']],
      run: () => { window.location.href = 'hizmetler.html#yazilim'; }
    },
    {
      id: 'ref-keci',
      cat: 'reference',
      code: '280B',
      title: 'Keçi Aksesuar — Başarı Hikâyesi',
      type: 'Referans',
      badge: 'E-TİCARET REFERANSI',
      desc: '280.000 takipçili e-ticaret markasının Meta reklam yönetimi ve içerik üretim süreçleri.',
      meta: [['Kitle', '280.000+ Takipçi'], ['Sektör', 'E-Ticaret & Aksesuar'], ['Hizmet', 'Meta Reklam + İçerik']],
      run: () => { window.location.href = 'referanslar.html#markalar'; }
    },
    {
      id: 'ref-hare',
      cat: 'reference',
      code: '25B',
      title: 'Hare Kuaför & Güzellik — Başarı Hikâyesi',
      type: 'Referans',
      badge: 'GÜZELLİK REFERANSI',
      desc: 'Ankara Keçiören öncü güzellik merkezinin kurumsal kimlik ve Meta reklam yönetimi.',
      meta: [['Kitle', '24.900+ Takipçi'], ['Konum', 'Ankara Keçiören'], ['Hizmet', 'Kimlik + Meta Reklam']],
      run: () => { window.location.href = 'referanslar.html#markalar'; }
    },
    {
      id: 'ref-all',
      cat: 'reference',
      code: '360°',
      title: 'Tüm Referanslar ve Kreatif Arşiv',
      type: 'Portfolyo',
      badge: '7+ MARKA · 13+ KAMPANYA',
      desc: 'Birlikte büyüdüğümüz tüm markaları ve stüdyomuzdan çıkan gerçek gönderileri inceleyin.',
      meta: [['Toplam Erişim', '347.000+ Takipçi'], ['Kategoriler', '6 Uzmanlık Alanı'], ['Durum', 'Aktif Portfolyo']],
      run: () => { window.location.href = 'referanslar.html'; }
    },
    {
      id: 'act-insta',
      cat: 'action',
      code: 'DM',
      title: 'Instagram @peymedya Profilini Aç',
      type: 'İletişim',
      badge: 'DOĞRUDAN MESAJ',
      desc: 'Instagram üzerinden çalışmalarımızı inceleyin veya doğrudan DM gönderin.',
      meta: [['Hesap', '@peymedya'], ['Yanıt Süresi', 'Aynı Gün İçinde'], ['Platform', 'Instagram']],
      run: () => { window.open(INSTA_URL, '_blank', 'noopener'); }
    },
    {
      id: 'act-mail',
      cat: 'action',
      code: '@',
      title: 'E-posta Adresini Kopyala (iletisim@peymedya.com)',
      type: 'İletişim',
      badge: 'HIZLI KOPYALA',
      desc: 'Kurumsal e-posta adresimizi panoya kopyalar.',
      meta: [['E-posta', MAIL_TO], ['İşlem', 'Panoya Kopyala'], ['Yanıt', 'Aynı Gün']],
      run: async () => {
        try { await navigator.clipboard.writeText(MAIL_TO); } catch {}
        alert('E-posta adresi kopyalandı: ' + MAIL_TO);
      }
    }
  ];

  const backdrop = document.createElement('div');
  backdrop.className = 'cmdk-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Pey Medya Hızlı Komut Merkezi');
  backdrop.innerHTML = `
    <div class="cmdk-modal">
      <div class="cmdk-search-bar">
        <svg class="ico" aria-hidden="true"><use href="#i-search"/></svg>
        <input type="text" class="cmdk-input" id="cmdkInput" placeholder="Hizmet, referans veya hızlı aksiyon arayın... (Örn: Prodüksiyon, Reklam, Keçi)" autocomplete="off">
        <span class="kbd kbd--dark">ESC</span>
      </div>
      <div class="cmdk-filters" role="tablist" aria-label="Filtreler">
        <button type="button" class="cmdk-filter is-active" data-cmdk-cat="all">Tümü</button>
        <button type="button" class="cmdk-filter" data-cmdk-cat="service">Hizmetler (6)</button>
        <button type="button" class="cmdk-filter" data-cmdk-cat="reference">Referanslar</button>
        <button type="button" class="cmdk-filter" data-cmdk-cat="action">Hızlı Aksiyonlar</button>
      </div>
      <div class="cmdk-body">
        <div class="cmdk-list" id="cmdkList" role="listbox"></div>
        <div class="cmdk-inspector" id="cmdkInspector">
          <div class="cmdk-insp-head">
            <span class="cmdk-insp-badge" id="cmdkInspBadge">PEY KOMUT MERKEZİ</span>
            <h4 id="cmdkInspTitle">Seçim yapın</h4>
            <p id="cmdkInspDesc">Detayları görmek için listeden bir öğe seçin.</p>
          </div>
          <div class="cmdk-info-table" id="cmdkInspMeta"></div>
        </div>
      </div>
      <div class="cmdk-footer">
        <span><strong>Pey Medya</strong> · Kısayol Navigasyonu</span>
        <div class="cmdk-footer-keys">
          <span><kbd class="kbd kbd--dark">↑</kbd><kbd class="kbd kbd--dark">↓</kbd> Gezin</span>
          <span><kbd class="kbd kbd--dark">↵</kbd> Aç</span>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const input = $('#cmdkInput', backdrop);
  const listEl = $('#cmdkList', backdrop);
  const filterBtns = $$('[data-cmdk-cat]', backdrop);
  const inspBadge = $('#cmdkInspBadge', backdrop);
  const inspTitle = $('#cmdkInspTitle', backdrop);
  const inspDesc = $('#cmdkInspDesc', backdrop);
  const inspMeta = $('#cmdkInspMeta', backdrop);

  let currentCat = 'all';
  let filtered = [...ITEMS];
  let selIdx = 0;

  function renderInspector(item) {
    if (!item) return;
    inspBadge.textContent = item.badge;
    inspTitle.textContent = item.title;
    inspDesc.textContent = item.desc;
    inspMeta.innerHTML = item.meta
      .map(([k, v]) => `<div class="cmdk-info-row"><span>${k}</span><b>${v}</b></div>`)
      .join('');
  }

  function renderList() {
    const q = (input.value || '').trim().toLocaleLowerCase('tr');
    filtered = ITEMS.filter(it => {
      const catOk = currentCat === 'all' || it.cat === currentCat;
      const qOk = !q || it.title.toLocaleLowerCase('tr').includes(q) || it.desc.toLocaleLowerCase('tr').includes(q);
      return catOk && qOk;
    });
    if (selIdx >= filtered.length) selIdx = 0;

    if (!filtered.length) {
      listEl.innerHTML = `<div style="padding:24px 14px;color:rgba(255,255,255,.5);font-size:13.5px;text-align:center">Eşleşen sonuç bulunamadı.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((it, i) => `
      <button type="button" class="cmdk-item ${i === selIdx ? 'is-selected' : ''}" data-idx="${i}" role="option" aria-selected="${i === selIdx}">
        <span class="cmdk-item-left">
          <span class="cmdk-item-ic">${it.code}</span>
          <span class="cmdk-item-title">${it.title}</span>
        </span>
        <span class="cmdk-item-type">${it.type}</span>
      </button>
    `).join('');

    renderInspector(filtered[selIdx]);

    $$('.cmdk-item', listEl).forEach(btn => {
      const idx = parseInt(btn.dataset.idx, 10);
      btn.addEventListener('mouseenter', () => {
        selIdx = idx;
        $$('.cmdk-item', listEl).forEach((b, k) => b.classList.toggle('is-selected', k === selIdx));
        renderInspector(filtered[selIdx]);
      });
      btn.addEventListener('click', () => {
        const target = filtered[idx];
        closeCmdk();
        if (target) target.run();
      });
    });
  }

  function openCmdk() {
    backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    input.value = '';
    selIdx = 0;
    renderList();
    setTimeout(() => input.focus(), 40);
  }

  function closeCmdk() {
    backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
      currentCat = btn.dataset.cmdkCat;
      selIdx = 0;
      renderList();
      input.focus();
    });
  });

  input.addEventListener('input', () => {
    selIdx = 0;
    renderList();
  });

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeCmdk();
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cmdk-open]')) {
      e.preventDefault();
      openCmdk();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      backdrop.classList.contains('is-open') ? closeCmdk() : openCmdk();
      return;
    }
    if (!backdrop.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeCmdk();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length) {
        selIdx = (selIdx + 1) % filtered.length;
        renderList();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length) {
        selIdx = (selIdx - 1 + filtered.length) % filtered.length;
        renderList();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = filtered[selIdx];
      if (item) {
        closeCmdk();
        item.run();
      }
    }
  });
}
