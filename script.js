/* ==========================================================
   PEY MEDYA — Etkileşim Motoru (v3)
   - SVG ikon sprite'ı
   - Navigasyon, kaydırma ile belirme, sayaçlar
   - REC vizörü (timecode, otomatik odak, sahne seçici, imleç artısı)
   - Hizmet sekmeleri, proje planlayıcı, 3D eğim
   - Portfolyo şeridi, lightbox, filtre, SSS, iletişim formu
   ========================================================== */
'use strict';

const $  = (s, p = document) => p.querySelector(s);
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
  initNav();
  initReveal();
  initCounters();
  initHero();
  initTabs('#svc');
  initPlanner();
  initTilt();
  initReel();
  initLightbox();
  initFilter();
  initFaq();
  initContactForm();
  initSubnavSpy();
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
});

/* ──────────────────────────────────────────
   2. NAVİGASYON
────────────────────────────────────────── */
function initNav() {
  const nav = $('#siteNav'), toggle = $('#navToggle'), menu = $('#navMenu');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (!toggle || !menu) return;
  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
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
   3. KAYDIRMA İLE BELİRME
────────────────────────────────────────── */
function initReveal() {
  const els = $$('.reveal');
  if (!els.length) return;
  if (REDUCE || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { threshold: 0.04, rootMargin: '0px 0px 48px 0px' });
  els.forEach(e => io.observe(e));
}

/* ──────────────────────────────────────────
   4. SAYAÇLAR
────────────────────────────────────────── */
function initCounters() {
  const els = $$('[data-count]');
  if (!els.length || REDUCE || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, end = parseFloat(el.dataset.count), dur = 1400, t0 = performance.now();
      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(end * e);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  els.forEach(el => { el.textContent = '0'; io.observe(el); });
}

/* ──────────────────────────────────────────
   5. REC VİZÖR HERO
────────────────────────────────────────── */
function initHero() {
  const vf = $('#vf');
  if (!vf) return;

  const stage = $('#vfStage'), posters = $$('.poster', stage), modes = $$('.mode', vf);
  const af = $('#vfAf'), afTag = $('#vfAfTag'), cross = $('#vfCross'), coords = $('#vfCoords'), tc = $('#vfTimecode');
  const lower = $('#vfLower'), lNo = $('#vfLowerNo'), lTitle = $('#vfLowerTitle'), lText = $('#vfLowerText');
  const crossH = $('.h', cross), crossV = $('.v', cross), ring = $('.ring', cross);
  const N = posters.length, DUR = 6500;

  let active = 0, auto = !REDUCE, hovering = false, inView = true, progress = 0, huntTimers = [];

  /* — yerleşim — */
  function layout(animate) {
    posters.forEach((p, i) => { p.dataset.pos = String((i - active + N) % N); });
    modes.forEach((m, i) => { m.classList.toggle('is-active', i === active); m.setAttribute('aria-selected', String(i === active)); m.tabIndex = i === active ? 0 : -1; if (i !== active) m.style.setProperty('--p', 0); });
    const m = modes[active];
    lNo.textContent = String(active + 1).padStart(2, '0');
    lTitle.textContent = m.dataset.title; lText.textContent = m.dataset.text;
    if (animate) { lower.classList.remove('is-swap'); void lower.offsetWidth; lower.classList.add('is-swap'); }
  }

  /* — otomatik odak — */
  const setAF = (x, y) => { af.style.transform = `translate(${x}px, ${y}px)`; };
  const frontTarget = () => { const p = posters[active]; return { x: p.offsetLeft + p.offsetWidth / 2, y: p.offsetTop + p.offsetHeight * 0.34 }; };
  function hunt(t) {
    huntTimers.forEach(clearTimeout); huntTimers = [];
    af.classList.remove('is-locked'); af.classList.add('is-hunting'); afTag.textContent = 'AF …';
    const seq = REDUCE ? [[0, 0]] : [[48, -34], [-28, 26], [16, -12], [0, 0]];
    seq.forEach(([dx, dy], i) => huntTimers.push(setTimeout(() => {
      setAF(t.x + dx, t.y + dy);
      if (i === seq.length - 1) { af.classList.remove('is-hunting'); af.classList.add('is-locked'); afTag.textContent = 'AF · KİLİT'; }
    }, 140 + i * 200)));
  }

  function goTo(i, byUser) {
    if (byUser) { auto = false; modes.forEach(m => m.style.setProperty('--p', 0)); }
    active = (i + N) % N; progress = 0;
    layout(true); hunt(frontTarget());
  }

  /* — etkileşim — */
  modes.forEach((m, i) => m.addEventListener('click', () => { if (i !== active) goTo(i, true); }));
  $('.vf-modes', vf).addEventListener('keydown', (e) => {
    const k = e.key; if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
    e.preventDefault(); goTo(active + (k === 'ArrowRight' ? 1 : -1), true); modes[active].focus();
  });
  posters.forEach((p, i) => p.addEventListener('click', (e) => { if (i !== active) { e.stopPropagation(); goTo(i, true); } }));
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  stage.addEventListener('pointerleave', () => { hovering = false; });
  stage.addEventListener('click', (e) => {          // dokun-odakla
    if (e.target.closest('.lower-third')) return;
    const r = stage.getBoundingClientRect();
    hunt({ x: e.clientX - r.left, y: e.clientY - r.top });
    vf.classList.add('is-tap'); setTimeout(() => vf.classList.remove('is-tap'), 280);
  });

  /* — imleç artısı + paralaks — */
  let tx = 0, ty = 0, cx = 0, cy = 0, tpx = 0, tpy = 0, px = 0, py = 0, pointerOn = false;
  if (!COARSE && !REDUCE) {
    vf.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = vf.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!pointerOn) { pointerOn = true; cx = tx; cy = ty; vf.classList.add('is-pointer'); }
      tpx = -Math.max(-1, Math.min(1, (e.clientX - (sr.left + sr.width / 2)) / (sr.width / 2))) * 18;
      tpy = -Math.max(-1, Math.min(1, (e.clientY - (sr.top + sr.height / 2)) / (sr.height / 2))) * 14;
      coords.textContent = `X ${(tx / r.width).toFixed(2)} · Y ${(ty / r.height).toFixed(2)}`;
      vf.classList.toggle('is-over-ui', !!e.target.closest('a, button, .poster:not([data-pos="0"])'));
    });
    vf.addEventListener('pointerleave', () => { pointerOn = false; vf.classList.remove('is-pointer'); tpx = tpy = 0; });
  }

  /* — ana döngü: timecode + ilerleme + imleç — */
  const t0 = performance.now(); let last = t0, lastTc = '';
  function loop(now) {
    const dt = Math.min(now - last, 80); last = now;

    const ms = now - t0, f = Math.floor(ms / 40) % 25, s = Math.floor(ms / 1000) % 60, m = Math.floor(ms / 60000) % 60, h = Math.floor(ms / 3600000);
    const code = [h, m, s, f].map(v => String(v).padStart(2, '0')).join(':');
    if (code !== lastTc) { tc.textContent = code; lastTc = code; }

    if (auto && inView && !hovering && !document.hidden) {
      progress += dt;
      modes[active].style.setProperty('--p', Math.min(progress / DUR, 1).toFixed(3));
      if (progress >= DUR) goTo(active + 1, false);
    }

    if (pointerOn) {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      crossH.style.transform = `translateY(${cy}px)`; crossV.style.transform = `translateX(${cx}px)`;
      ring.style.transform = `translate(${cx}px, ${cy}px)`;
    }
    px += (tpx - px) * 0.08; py += (tpy - py) * 0.08;
    if (Math.abs(px - tpx) > 0.02 || Math.abs(py - tpy) > 0.02 || pointerOn) {
      stage.style.setProperty('--px', px.toFixed(2) + 'px'); stage.style.setProperty('--py', py.toFixed(2) + 'px');
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { inView = en.isIntersecting; }, { threshold: 0.25 }).observe(vf);
  window.addEventListener('resize', () => { if (vf.classList.contains('is-live')) setAF(frontTarget().x, frontTarget().y); });

  /* — açılış — */
  layout(false);
  setAF(stage.clientWidth / 2, stage.clientHeight / 2);
  const boot = () => { vf.classList.add('is-live'); layout(false); hunt(frontTarget()); };
  if (REDUCE) boot(); else setTimeout(boot, 900);
}

/* ──────────────────────────────────────────
   6. SEKMELER (hizmetler)
────────────────────────────────────────── */
function initTabs(sel) {
  const root = $(sel); if (!root) return;
  const tabs = $$('[role="tab"]', root), panels = $$('[role="tabpanel"]', root);
  function select(i, focus) {
    tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
    if (focus) tabs[i].focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length; let to = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = (i + 1) % n;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = (i - 1 + n) % n;
      else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = n - 1;
      if (to !== null) { e.preventDefault(); select(to, true); }
    });
  });
}

/* ──────────────────────────────────────────
   7. PROJE PLANLAYICI
────────────────────────────────────────── */
function trJoin(arr) { return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' ve ' + arr[arr.length - 1]; }

function initPlanner() {
  const svcWrap = $('#plService'), goalWrap = $('#plGoal');
  if (!svcWrap || !goalWrap) return;
  const list = $('#plList'), text = $('#plText'), formBtn = $('#plForm'), mailBtn = $('#plMail'), instaBtn = $('#plInsta');
  const chosen = new Set(); let goal = '';

  function render() {
    const sv = [...chosen];
    list.innerHTML = sv.length
      ? [...sv, ...(goal ? ['Hedef: ' + goal] : [])].map(v => `<li>${v}</li>`).join('')
      : '<li class="empty">Henüz hizmet seçmedin</li>';
    let msg;
    if (!sv.length) msg = 'Soldan ihtiyacın olan hizmetleri ve hedefini seç; brief metnin burada oluşsun.';
    else msg = `Merhaba Pey Medya, ${goal ? goal.toLocaleLowerCase('tr') + ' hedefiyle ' : ''}${trJoin(sv)} konusunda destek almak istiyorum. Detayları konuşabilir miyiz?`;
    text.textContent = msg;
    const q = new URLSearchParams();
    if (sv.length) q.set('hizmet', sv.join('|')); if (goal) q.set('hedef', goal);
    if (formBtn) formBtn.href = 'iletisim.html' + (q.toString() ? '?' + q.toString() : '');
    if (mailBtn) mailBtn.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Pey Medya — Proje Talebi')}&body=${encodeURIComponent(msg)}`;
  }

  if (instaBtn) {
    instaBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      try { await navigator.clipboard.writeText(text.textContent); } catch {}
      instaBtn.textContent = 'Kopyalandı! Instagram Açılıyor...';
      setTimeout(() => {
        instaBtn.innerHTML = 'Instagram DM\'den İlet <svg class="ico ico-go"><use href="#i-arrow"/></svg>';
      }, 2200);
      window.open(INSTA_URL, '_blank', 'noopener');
    });
  }

  $$('.chip', svcWrap).forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    c.setAttribute('aria-pressed', String(on)); on ? chosen.add(c.dataset.v) : chosen.delete(c.dataset.v); render();
  }));
  const goals = $$('.chip', goalWrap);
  goals.forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    goals.forEach(g => g.setAttribute('aria-pressed', 'false'));
    c.setAttribute('aria-pressed', String(on)); goal = on ? c.dataset.v : ''; render();
  }));
  render();
}

/* ──────────────────────────────────────────
   8. 3D EĞİM
────────────────────────────────────────── */
function initTilt() {
  if (COARSE || REDUCE) return;
  $$('[data-tilt]').forEach(el => {
    const zone = el.parentElement, card = $('.tilt-card', el) || el;
    zone.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const mx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), my = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const cx = Math.max(-1.2, Math.min(1.2, mx)), cy = Math.max(-1.2, Math.min(1.2, my));
      el.style.transform = `perspective(900px) rotateY(${cx * 9}deg) rotateX(${-cy * 9}deg)`;
      card.style.setProperty('--gx', (50 + cx * 40) + '%'); card.style.setProperty('--gy', (50 + cy * 40) + '%');
    });
    zone.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* ──────────────────────────────────────────
   9. PORTFOLYO ŞERİDİ (sürükle-kaydır)
────────────────────────────────────────── */
function initReel() {
  const reel = $('#reel'); if (!reel) return;
  let down = false, startX = 0, startL = 0, moved = false;
  reel.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; startX = e.clientX; startL = reel.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) { moved = true; reel.classList.add('is-drag'); }
    if (moved) reel.scrollLeft = startL - dx;
  });
  window.addEventListener('pointerup', () => { if (down) { down = false; setTimeout(() => reel.classList.remove('is-drag'), 0); } });
  reel.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

/* ──────────────────────────────────────────
   10. LIGHTBOX
────────────────────────────────────────── */
function initLightbox() {
  if (!$('[data-lb]')) return;
  const lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Görsel görüntüleyici');
  lb.innerHTML = `
    <span class="lb-count" aria-hidden="true"></span>
    <button class="lb-btn lb-close" aria-label="Kapat"><svg class="ico"><use href="#i-x"/></svg></button>
    <button class="lb-btn lb-prev" aria-label="Önceki"><svg class="ico"><use href="#i-left"/></svg></button>
    <button class="lb-btn lb-next" aria-label="Sonraki"><svg class="ico"><use href="#i-right"/></svg></button>
    <figure class="lb-fig"><img class="lb-img" alt=""><figcaption class="lb-cap"><b></b><span></span></figcaption></figure>`;
  document.body.appendChild(lb);
  const img = $('.lb-img', lb), tt = $('.lb-cap b', lb), tx = $('.lb-cap span', lb), cnt = $('.lb-count', lb);
  const closeBtn = $('.lb-close', lb), prev = $('.lb-prev', lb), next = $('.lb-next', lb);
  let items = [], idx = 0, lastFocus = null;

  const collect = () => $$('[data-lb]').filter(el => !el.classList.contains('is-hidden'));
  function show(i) {
    idx = (i + items.length) % items.length; const d = items[idx].dataset;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    img.src = d.src; img.alt = d.title + ' — Pey Medya paylaşımı'; tt.textContent = d.title; tx.textContent = d.text;
    cnt.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    [1, -1].forEach(o => { const n = items[(idx + o + items.length) % items.length]; if (n) { const im = new Image(); im.src = n.dataset.src; } });
  }
  function open(el) {
    items = collect(); idx = Math.max(0, items.indexOf(el)); lastFocus = document.activeElement;
    show(idx); lb.classList.add('is-open'); document.body.style.overflow = 'hidden'; closeBtn.focus();
  }
  function close() { lb.classList.remove('is-open'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }

  document.addEventListener('click', (e) => { const el = e.target.closest('[data-lb]'); if (el) open(el); });
  closeBtn.addEventListener('click', close);
  prev.addEventListener('click', () => show(idx - 1)); next.addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lb-fig')) close(); });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'Tab') {
      const f = [closeBtn, prev, next], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  let sx = 0;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
}

/* ──────────────────────────────────────────
   11. FİLTRE
────────────────────────────────────────── */
function initFilter() {
  const bar = $('#filterBar'), gal = $('#gallery'); if (!bar || !gal) return;
  const btns = $$('[data-filter]', bar);
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.filter;
    $$('.work', gal).forEach(w => {
      const show = f === 'all' || w.dataset.cat === f;
      w.classList.toggle('is-hidden', !show);
      if (show) { w.classList.remove('is-in'); void w.offsetWidth; w.classList.add('is-in'); }
    });
  }));
}

/* ──────────────────────────────────────────
   12. SSS
────────────────────────────────────────── */
function initFaq() {
  const items = $$('.faq-item'); if (!items.length) return;
  items.forEach(it => $('.faq-q', it).addEventListener('click', () => {
    const open = !it.classList.contains('is-open');
    items.forEach(o => { o.classList.remove('is-open'); $('.faq-q', o).setAttribute('aria-expanded', 'false'); });
    if (open) { it.classList.add('is-open'); $('.faq-q', it).setAttribute('aria-expanded', 'true'); }
  }));
}

/* ──────────────────────────────────────────
   13. İLETİŞİM FORMU
────────────────────────────────────────── */
function initContactForm() {
  const form = $('#briefForm'); if (!form) return;
  const chips = $$('#fServices .chip');
  const q = new URLSearchParams(location.search);

  (q.get('hizmet') || '').split('|').filter(Boolean).forEach(v => {
    const c = chips.find(x => x.dataset.v.toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr'));
    if (c) c.setAttribute('aria-pressed', 'true');
  });
  if (q.get('hedef')) $('#fMsg').value = `Ana hedefim: ${q.get('hedef').toLocaleLowerCase('tr')}. `;
  chips.forEach(c => c.addEventListener('click', () => c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'))));

  const val = {
    fName:    v => v.trim().length >= 2,
    fContact: v => v.trim().length >= 3,
    fMsg:     v => v.trim().length >= 5,
  };
  const fields = Object.keys(val).map(id => $('#' + id)).filter(Boolean);
  fields.forEach(f => f.addEventListener('input', () => f.closest('.field')?.classList.remove('has-error')));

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
    const name = $('#fName').value.trim();
    const msg = $('#fMsg').value.trim();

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
  const edit = $('#formEdit'); if (edit) edit.addEventListener('click', () => form.classList.remove('is-done'));
}

/* ──────────────────────────────────────────
   14. HİZMETLER — ALT MENÜ TAKİBİ
────────────────────────────────────────── */
function initSubnavSpy() {
  const sub = $('#subnav'); if (!sub || !('IntersectionObserver' in window)) return;
  const links = $$('a', sub), map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const inner = $('.subnav-inner', sub);
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(l => l.classList.remove('is-active'));
      const a = map.get(en.target.id); if (!a) return;
      a.classList.add('is-active');
      inner.scrollTo({ left: a.offsetLeft - inner.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  $$('[data-spy]').forEach(s => io.observe(s));
}
