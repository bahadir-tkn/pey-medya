/* ==========================================================
   PEY MEDYA — Etkileşim Motoru (v4 · 2026)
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
   12. Proje planlayıcı
   13. 3D eğim (tilt)
   14. Portfolyo şeridi (drag-scroll)
   15. Lightbox
   16. Filtre
   17. SSS
   18. İletişim formu
   19. Alt menü takibi
   20. Ambient orbs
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
  injectCursor();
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
  initFaq();
  initContactForm();
  initSubnavSpy();
  initAmbientOrbs();
  initSvcVisualHover();

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
});

/* ──────────────────────────────────────────
   2. ÖZEL İMLEÇ (Kamera Nişangahı)
────────────────────────────────────────── */
function injectCursor() {
  if (COARSE || REDUCE) return;

  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.innerHTML = `
    <div class="cursor-ring">
      <div class="cursor-dot"></div>
      <div class="cursor-cross-h"></div>
      <div class="cursor-cross-v"></div>
    </div>
  `;
  document.body.appendChild(cursor);

  let cx = -100, cy = -100; // başlangıçta ekran dışı
  let tx = -100, ty = -100;
  let animId;

  // Smooth easing
  function lerp(a, b, t) { return a + (b - a) * t; }

  function loop() {
    cx = lerp(cx, tx, 0.18);
    cy = lerp(cy, ty, 0.18);
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    animId = requestAnimationFrame(loop);
  }
  loop();

  document.addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
  });

  document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity = '1'; });

  // Cursor durum yönetimi
  const HOVER_SEL = 'a, button, [role="button"], [data-lb], .mode, .chip, .svc-tab, .ref-card, .poster, .work, .step, .pillar, .channel, .faq-q, .nav-link, .btn';
  const TEXT_SEL = 'p, h1, h2, h3, h4, li, span, label';

  document.addEventListener('mouseover', (e) => {
    const el = e.target;
    if (el.closest(HOVER_SEL)) {
      document.body.classList.add('cursor-hover');
      document.body.classList.remove('cursor-text', 'cursor-drag', 'cursor-magnetic');
    } else if (el.closest('[data-magnetic]')) {
      document.body.classList.add('cursor-magnetic');
      document.body.classList.remove('cursor-hover', 'cursor-text', 'cursor-drag');
    } else if (el.closest(TEXT_SEL) && !el.closest(HOVER_SEL)) {
      document.body.classList.add('cursor-text');
      document.body.classList.remove('cursor-hover', 'cursor-drag', 'cursor-magnetic');
    } else {
      document.body.classList.remove('cursor-hover', 'cursor-text', 'cursor-drag', 'cursor-magnetic');
    }
  });

  // Drag durumu
  document.addEventListener('mousedown', () => {
    document.body.classList.add('cursor-drag');
  });
  document.addEventListener('mouseup', () => {
    document.body.classList.remove('cursor-drag');
  });
}

/* ──────────────────────────────────────────
   3. LOADING SCREEN
────────────────────────────────────────── */
function injectLoader() {
  if (REDUCE) return;

  // Sadece ilk ziyarette göster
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

  // ~1.8 sn sonra gizle
  setTimeout(() => {
    loader.classList.add('is-done');
    sessionStorage.setItem('pey-loaded', '1');
    setTimeout(() => loader.remove(), 700);
  }, 1850);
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
    const pct = (window.scrollY / (d.scrollHeight - d.clientHeight)) * 100;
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

  // Sayfa yüklendiğinde fade-in
  overlay.classList.add('is-entering');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      overlay.style.opacity = '0';
    });
  });

  // İç linklerde fade-out
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') ||
        href.startsWith('http') || link.target === '_blank') return;

    e.preventDefault();
    overlay.style.transition = 'opacity .38s cubic-bezier(.4,0,1,1)';
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'all';

    setTimeout(() => {
      window.location.href = href;
    }, 400);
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
   8. SAYAÇLAR (Easing ile)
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
      const dur = 1600;
      const t0 = performance.now();

      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        // Quintic easing out
        const e = 1 - Math.pow(1 - p, 5);
        el.textContent = end >= 100 ? Math.round(end * e) : (end * e).toFixed(end % 1 ? 1 : 0);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });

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
    }, 150 + i * 220)));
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

  // İmleç artısı + paralaks
  let tx = 0, ty = 0, cx2 = 0, cy2 = 0, tpx = 0, tpy = 0, px = 0, py = 0, pointerOn = false;

  if (!COARSE && !REDUCE && cross) {
    vf.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = vf.getBoundingClientRect();
      const sr = stage ? stage.getBoundingClientRect() : r;
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!pointerOn) { pointerOn = true; cx2 = tx; cy2 = ty; vf.classList.add('is-pointer'); }
      tpx = -Math.max(-1, Math.min(1, (e.clientX - (sr.left + sr.width / 2)) / (sr.width / 2))) * 20;
      tpy = -Math.max(-1, Math.min(1, (e.clientY - (sr.top + sr.height / 2)) / (sr.height / 2))) * 15;
      if (coords) coords.textContent = `X ${(tx / r.width).toFixed(2)} · Y ${(ty / r.height).toFixed(2)}`;
      vf.classList.toggle('is-over-ui', !!e.target.closest('a, button, .poster:not([data-pos="0"])'));
    });
    vf.addEventListener('pointerleave', () => {
      pointerOn = false; vf.classList.remove('is-pointer', 'is-over-ui');
      tpx = tpy = 0;
    });
  }

  // Ana döngü
  const t0 = performance.now(); let last = t0, lastTc = '';
  function loop(now) {
    const dt = Math.min(now - last, 80); last = now;

    if (tc) {
      const ms = now - t0;
      const f = Math.floor(ms / 40) % 25, s = Math.floor(ms / 1000) % 60;
      const m = Math.floor(ms / 60000) % 60, h = Math.floor(ms / 3600000);
      const code = [h, m, s, f].map(v => String(v).padStart(2, '0')).join(':');
      if (code !== lastTc) { tc.textContent = code; lastTc = code; }
    }

    if (auto && inView && !hovering && !document.hidden) {
      progress += dt;
      if (modes[active]) modes[active].style.setProperty('--p', Math.min(progress / DUR, 1).toFixed(3));
      if (progress >= DUR) goTo(active + 1, false);
    }

    if (pointerOn && crossH && crossV && ring) {
      cx2 += (tx - cx2) * 0.2; cy2 += (ty - cy2) * 0.2;
      crossH.style.transform = `translateY(${cy2}px)`;
      crossV.style.transform = `translateX(${cx2}px)`;
      ring.style.transform = `translate(${cx2}px, ${cy2}px)`;
    }

    px += (tpx - px) * 0.07; py += (tpy - py) * 0.07;
    if (stage && (Math.abs(px - tpx) > 0.02 || Math.abs(py - tpy) > 0.02 || pointerOn)) {
      stage.style.setProperty('--px', px.toFixed(2) + 'px');
      stage.style.setProperty('--py', py.toFixed(2) + 'px');
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; }, { threshold: 0.2 }).observe(vf);
  }

  window.addEventListener('resize', () => {
    if (vf.classList.contains('is-live')) setAF(frontTarget().x, frontTarget().y);
  });

  // Açılış
  layout(false);
  setAF(stage ? stage.clientWidth / 2 : 300, stage ? stage.clientHeight / 2 : 240);
  const boot = () => { vf.classList.add('is-live'); layout(false); hunt(frontTarget()); };
  if (REDUCE) boot(); else setTimeout(boot, 1000);
}

/* ──────────────────────────────────────────
   10. MAGNETİK BUTONLAR
────────────────────────────────────────── */
function initMagneticButtons() {
  if (COARSE || REDUCE) return;

  $$('.btn--primary, .btn--light, [data-magnetic]').forEach(btn => {
    if (btn.closest('.nav-menu')) return; // Mobil menüdeki butonları atla

    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const mx = e.clientX - r.left - r.width / 2;
      const my = e.clientY - r.top - r.height / 2;
      const strength = 0.28;
      btn.style.transform = `translate(${mx * strength}px, ${my * strength}px) translateY(-3px)`;
    });

    btn.addEventListener('mouseleave', () => {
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
}

/* ──────────────────────────────────────────
   12. PROJE PLANLAYICI
────────────────────────────────────────── */
function trJoin(arr) {
  return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' ve ' + arr[arr.length - 1];
}

function initPlanner() {
  const svcWrap = $('#plService'), goalWrap = $('#plGoal');
  if (!svcWrap || !goalWrap) return;
  const list = $('#plList'), text = $('#plText');
  const formBtn = $('#plForm'), mailBtn = $('#plMail'), instaBtn = $('#plInsta');
  const chosen = new Set(); let goal = '';

  function render() {
    const sv = [...chosen];
    if (list) {
      list.innerHTML = sv.length
        ? [...sv, ...(goal ? ['Hedef: ' + goal] : [])].map(v => `<li>${v}</li>`).join('')
        : '<li class="empty">Henüz hizmet seçmediniz</li>';
    }

    let msg;
    if (!sv.length) msg = 'Soldan ihtiyacınız olan hizmetleri ve hedefinizi seçin; brief metniniz burada oluşsun.';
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
   13. 3D EĞİM (Tilt)
────────────────────────────────────────── */
function initTilt() {
  if (COARSE || REDUCE) return;

  $$('[data-tilt]').forEach(el => {
    const zone = el.parentElement || el;
    const card = $('.tilt-card', el) || el;

    zone.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const mx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const my = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const cx2 = Math.max(-1.2, Math.min(1.2, mx));
      const cy2 = Math.max(-1.2, Math.min(1.2, my));
      el.style.transform = `perspective(1000px) rotateY(${cx2 * 8}deg) rotateX(${-cy2 * 8}deg)`;
      card.style.setProperty('--gx', (50 + cx2 * 44) + '%');
      card.style.setProperty('--gy', (50 + cy2 * 44) + '%');
    });

    zone.addEventListener('pointerleave', () => {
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

  const collect = () => $$('[data-lb]').filter(el => !el.classList.contains('is-hidden'));

  function show(i) {
    idx = (i + items.length) % items.length;
    const d = items[idx].dataset;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    img.src = d.src;
    img.alt = (d.title || '') + ' — Pey Medya';
    tt.textContent = d.title || '';
    tx.textContent = d.text || '';
    cnt.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;

    // Önceden yükle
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
   16. FİLTRE
────────────────────────────────────────── */
function initFilter() {
  const bar = $('#filterBar'), gal = $('#gallery');
  if (!bar || !gal) return;
  const btns = $$('[data-filter]', bar);

  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.filter;

    $$('.work', gal).forEach((w, idx) => {
      const show = f === 'all' || w.dataset.cat === f;
      if (show) {
        w.classList.remove('is-hidden');
        w.style.transitionDelay = `${idx * 40}ms`;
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
      // Hepsini kapat
      items.forEach(o => {
        o.classList.remove('is-open');
        const q = $('.faq-q', o);
        if (q) q.setAttribute('aria-expanded', 'false');
      });
      // Tıklananı aç (eğer kapalıysa)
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
   20. AMBİENT ORBS (Dinamik arkaplan ışıkları)
────────────────────────────────────────── */
function initAmbientOrbs() {
  if (REDUCE) return;

  // Hero'ya parçacık ekle
  const hero = $('.hero');
  if (hero) {
    const particles = document.createElement('div');
    particles.className = 'hero-particles';
    particles.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 6; i++) {
      const p = document.createElement('div');
      p.className = 'hero-particle';
      particles.appendChild(p);
    }
    hero.appendChild(particles);
  }
}

/* ──────────────────────────────────────────
   21. HİZMET GÖRSELİ SPOTLIGHT (Mouse hover)
────────────────────────────────────────── */
function initSvcVisualHover() {
  if (COARSE) return;

  $$('.svc-visual').forEach(vis => {
    vis.addEventListener('mousemove', (e) => {
      const r = vis.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width * 100).toFixed(1);
      const y = ((e.clientY - r.top) / r.height * 100).toFixed(1);
      vis.style.setProperty('--mx', x + '%');
      vis.style.setProperty('--my', y + '%');
    });
  });
}
