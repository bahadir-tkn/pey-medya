/* ==========================================================
   PEY MEDYA — Interactive Engine v2.0
   Poppins / Dark Theme
   - Particle canvas hero
   - REC Viewfinder (timecode, crosshair, mode rotate)
   - Scroll-reveal IntersectionObserver
   - Animated stat counters
   - ROI budget simulator
   - 9:16 CSS video auto-play on viewport
   - Referans filter
   - FAQ accordion
   - Contact form (chip picker)
   - Footer year
   ========================================================== */

'use strict';

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

/* ──────────────────────────────────────────
   INIT ROUTER
────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initParticles();
  initViewfinderHero();
  initScrollReveal();
  initStatCounters();
  initRoiSimulator();
  initCssVideo916();
  initRefFilter();
  initFaqAccordion();
  initChipPicker();
  initBriefForm();
  setCurrentYear();
});

/* ──────────────────────────────────────────
   1. NAVIGATION
────────────────────────────────────────── */
function initNavigation() {
  const nav    = $('#siteNav');
  const toggle = $('#navToggle');
  const menu   = $('#navMenu');

  // Scroll glass effect
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Hamburger toggle
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
      toggle.setAttribute('aria-label', open ? 'Menüyü Kapat' : 'Menüyü Aç');
      // Animate spans
      const spans = $$('span', toggle);
      if (open) {
        spans[0].style.transform = 'translateY(7px) rotate(45deg)';
        spans[1].style.transform = 'translateY(-7px) rotate(-45deg)';
      } else {
        spans[0].style.transform = '';
        spans[1].style.transform = '';
      }
    });

    $$('.nav-link', menu).forEach(link => {
      link.addEventListener('click', () => {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Menüyü Aç');
        $$('span', toggle).forEach(s => s.style.transform = '');
      });
    });
  }

  // Active link highlight
  const path = window.location.pathname.split('/').pop() || 'index.html';
  $$('.nav-link').forEach(link => {
    const href = link.getAttribute('href')?.split('#')[0];
    if (href === path || (path === '' && href === 'index.html')) {
      link.classList.add('is-active');
    }
  });
}

/* ──────────────────────────────────────────
   2. PARTICLE CANVAS (Hero background)
────────────────────────────────────────── */
function initParticles() {
  const canvas = $('#heroCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, particles = [], animId;

  function resize() {
    const section = canvas.closest('section') || canvas.parentElement;
    W = canvas.width  = section.offsetWidth;
    H = canvas.height = section.offsetHeight;
  }

  function createParticle() {
    return {
      x:   Math.random() * W,
      y:   Math.random() * H,
      vx:  (Math.random() - 0.5) * 0.4,
      vy:  (Math.random() - 0.5) * 0.4,
      r:   Math.random() * 1.5 + 0.4,
      a:   Math.random() * 0.5 + 0.1,
      hue: Math.random() > 0.6 ? 220 : 200,
    };
  }

  function init() {
    resize();
    particles = Array.from({ length: 80 }, createParticle);
    if (animId) cancelAnimationFrame(animId);
    loop();
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, ${p.a})`;
      ctx.fill();
    });

    // Draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(61,107,255,${(1 - d / 100) * 0.12})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    animId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', init, { passive: true });
  init();
}

/* ──────────────────────────────────────────
   3. REC VIEWFINDER HERO
────────────────────────────────────────── */
function initViewfinderHero() {
  const vf        = $('#heroViewfinder');
  if (!vf) return;

  const tcEl      = $('#vfTimecode');
  const crosshair = $('#vfCrosshair');
  const coordsEl  = $('#vfCoords');
  const modes     = $$('.vf-mode-item', vf);

  // ── Live timecode
  let frames = 0;
  const pad  = n => String(n).padStart(2, '0');

  (function tick() {
    frames++;
    const f = frames % 25;
    const s = Math.floor(frames / 25) % 60;
    const m = Math.floor(frames / 1500) % 60;
    const h = (Math.floor(frames / 90000) + 14) % 24;
    if (tcEl) tcEl.textContent = `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
    requestAnimationFrame(tick);
  })();

  // ── Mouse crosshair tracker
  let lockTimer;
  vf.addEventListener('mousemove', e => {
    const rect = vf.getBoundingClientRect();
    const x    = Math.round(e.clientX - rect.left);
    const y    = Math.round(e.clientY - rect.top);

    if (crosshair) {
      crosshair.style.left = `${x}px`;
      crosshair.style.top  = `${y}px`;
    }

    if (coordsEl) {
      const nx = ((x / rect.width)  * 100).toFixed(1);
      const ny = ((y / rect.height) * 100).toFixed(1);
      coordsEl.textContent = `KADRAJ: X:${nx}% Y:${ny}% | 24mm f/2.8`;
    }

    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => {
      if (coordsEl) coordsEl.textContent = 'KADRAJ: X:— Y:— | 24mm f/2.8';
    }, 2000);
  });

  // ── Mode rotate every 2.5s
  let modeIdx = 0;
  setInterval(() => {
    modes[modeIdx]?.classList.remove('is-active');
    modeIdx = (modeIdx + 1) % modes.length;
    modes[modeIdx]?.classList.add('is-active');
  }, 2500);
}

/* ──────────────────────────────────────────
   4. SCROLL REVEAL (IntersectionObserver)
────────────────────────────────────────── */
function initScrollReveal() {
  const selectors = [
    '.reveal', '.reveal-left', '.reveal-right', '.reveal-scale',
    '.stagger-children', '.stat-card', '.svc-card', '.case-study-card',
    '.stair-step', '.about-highlight-item', '.ref-card', '.faq-item',
    '.contact-channel-card', '.hizmet-visual', '.ref-metric-card',
  ];

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  selectors.forEach(sel => {
    $$(sel).forEach(el => io.observe(el));
  });
}

/* ──────────────────────────────────────────
   5. ANIMATED STAT COUNTERS
────────────────────────────────────────── */
function initStatCounters() {
  const counters = $$('.stat-number[data-target]');
  if (!counters.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el      = entry.target;
      const target  = parseFloat(el.dataset.target);
      const decimal = parseInt(el.dataset.decimal ?? 0);
      const dur     = 1800;
      const start   = performance.now();

      function update(now) {
        const t       = Math.min((now - start) / dur, 1);
        const ease    = 1 - Math.pow(1 - t, 4); // easeOutQuart
        const current = target * ease;
        el.textContent = decimal > 0
          ? current.toFixed(decimal)
          : Math.round(current).toLocaleString('tr-TR');
        if (t < 1) requestAnimationFrame(update);
      }

      requestAnimationFrame(update);
      io.unobserve(el);
    });
  }, { threshold: 0.5 });

  counters.forEach(el => io.observe(el));
}

/* ──────────────────────────────────────────
   6. ROI BUDGET SIMULATOR
────────────────────────────────────────── */
function initRoiSimulator() {
  const slider     = $('#roiBudgetSlider');
  const budgetVal  = $('#roiBudgetValue');
  const reachVal   = $('#roiReachValue');
  const roasVal    = $('#roiRoasValue');
  const salesVal   = $('#roiSalesValue');

  if (!slider) return;

  function formatNum(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.', ',') + 'M';
    if (n >= 1_000)     return Math.round(n / 1_000).toLocaleString('tr-TR') + '.000';
    return n.toLocaleString('tr-TR');
  }

  function calc(budget) {
    // Realistic scaling — not promises, but model projections
    const reach = Math.round(budget * 22 + 100_000);
    const roas  = budget < 30_000 ? 4.2 : budget < 100_000 ? 4.8 : 5.3;
    const sales = Math.round(budget * roas);
    return { reach, roas, sales };
  }

  function update() {
    const b = parseInt(slider.value);
    const min = parseInt(slider.min);
    const max = parseInt(slider.max);
    const pct = ((b - min) / (max - min) * 100).toFixed(1) + '%';
    slider.style.setProperty('--track-pct', pct);

    const { reach, roas, sales } = calc(b);

    budgetVal.textContent = `₺${formatNum(b)}`;
    reachVal.textContent  = `${reach.toLocaleString('tr-TR')}+`;
    roasVal.textContent   = `${roas.toFixed(1)}x ROAS`;
    salesVal.textContent  = `₺${formatNum(sales)}`;
  }

  slider.addEventListener('input', update);
  update();
}

/* ──────────────────────────────────────────
   7. 9:16 CSS VIDEO — Auto play on viewport
────────────────────────────────────────── */
function initCssVideo916() {
  const video = $('#cssVideo916');
  if (!video) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // Small delay to feel like a real play trigger
        setTimeout(() => video.classList.add('playing'), 300);
        io.unobserve(video);
      }
    });
  }, { threshold: 0.4 });

  io.observe(video);
}

/* ──────────────────────────────────────────
   8. REFERANS FILTER (referanslar.html)
────────────────────────────────────────── */
function initRefFilter() {
  const filterBar = $('#filterBar');
  const grid      = $('#refGrid');
  if (!filterBar || !grid) return;

  const buttons = $$('.ref-filter-btn', filterBar);
  const cards   = $$('.ref-card', grid);

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');

      const filter = btn.dataset.filter;

      cards.forEach(card => {
        const cat = card.dataset.cat;
        const show = filter === 'all' || cat === filter;
        card.style.opacity     = show ? '1' : '0';
        card.style.transform   = show ? '' : 'scale(0.95)';
        card.style.transition  = 'opacity 0.35s, transform 0.35s';
        card.style.pointerEvents = show ? '' : 'none';
        // hide from flow after fade
        clearTimeout(card._hideTimer);
        if (!show) {
          card._hideTimer = setTimeout(() => { card.style.display = 'none'; }, 360);
        } else {
          card.style.display = '';
          requestAnimationFrame(() => {
            card.style.opacity   = '1';
            card.style.transform = '';
          });
        }
      });
    });
  });
}

/* ──────────────────────────────────────────
   9. FAQ ACCORDION (iletisim.html)
────────────────────────────────────────── */
function initFaqAccordion() {
  const items = $$('.faq-item');
  if (!items.length) return;

  items.forEach(item => {
    const question = $('.faq-question', item);
    if (!question) return;

    question.addEventListener('click', () => toggleFaq(item));

    question.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFaq(item);
      }
    });
  });

  function toggleFaq(item) {
    const isOpen = item.classList.contains('is-open');
    // Close all
    items.forEach(i => {
      i.classList.remove('is-open');
      const q = $('.faq-question', i);
      if (q) q.setAttribute('aria-expanded', 'false');
    });
    // Open clicked (if was closed)
    if (!isOpen) {
      item.classList.add('is-open');
      const q = $('.faq-question', item);
      if (q) q.setAttribute('aria-expanded', 'true');
    }
  }
}

/* ──────────────────────────────────────────
   10. CHIP PICKER
────────────────────────────────────────── */
function initChipPicker() {
  $$('.chip-item').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('is-selected');
    });
  });
}

/* ──────────────────────────────────────────
   11. BRIEF FORM — WhatsApp redirect
────────────────────────────────────────── */
function initBriefForm() {
  const form = $('#briefForm');
  if (!form) return;

  const WA_NUMBER = '905000000000';
  const noteEl    = $('#formNote');

  form.addEventListener('submit', e => {
    e.preventDefault();

    const name    = ($('#inpName',    form)?.value    || '').trim();
    const company = ($('#inpCompany', form)?.value    || '').trim();
    const contact = ($('#inpContact, #inpPhone', form)?.value || '').trim();
    const message = ($('#inpMessage', form)?.value    || '').trim();
    const budget  = ($('#inpBudget',  form)?.value    || '').trim();

    const selected = $$('.chip-item.is-selected', form).map(c => c.textContent.trim());

    if (!name || !contact) {
      showNote('⚠️ Lütfen ad soyad ve iletişim bilgisi giriniz.', 'error');
      return;
    }

    // Build WhatsApp message
    let text = `Merhaba Pey Medya,\n\n`;
    text += `*Ad Soyad:* ${name}\n`;
    if (company) text += `*Marka / Şirket:* ${company}\n`;
    text += `*İletişim:* ${contact}\n`;
    if (budget)  text += `*Reklam Bütçesi:* ${budget}\n`;
    if (selected.length) text += `*İlgilenilen Hizmetler:* ${selected.join(', ')}\n`;
    if (message) text += `\n*Hedef / Notlar:*\n${message}`;

    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

    showNote('✅ Yönlendiriliyorsunuz...', 'success');
    setTimeout(() => window.open(url, '_blank', 'noopener'), 600);
  });

  function showNote(msg, type) {
    if (!noteEl) return;
    noteEl.textContent = msg;
    noteEl.style.color = type === 'error' ? 'var(--rec-red)' : 'var(--sky)';
    setTimeout(() => { if (noteEl) noteEl.textContent = ''; }, 6000);
  }
}

/* ──────────────────────────────────────────
   12. FOOTER YEAR
────────────────────────────────────────── */
function setCurrentYear() {
  $$('.current-year').forEach(el => {
    el.textContent = new Date().getFullYear();
  });
}

/* ──────────────────────────────────────────
   13. STAIR STEPS — highlight on scroll
────────────────────────────────────────── */
(function initStairHighlight() {
  const stairs = $$('.stair-step');
  if (!stairs.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('in-view'), idx * 80);
      }
    });
  }, { threshold: 0.2 });
  stairs.forEach(s => io.observe(s));
})();

/* ──────────────────────────────────────────
   14. SMOOTH ANCHOR SCROLLING
────────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const id  = link.getAttribute('href').slice(1);
    const el  = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

/* ──────────────────────────────────────────
   15. PULSE BADGE DOTS — keep animating
────────────────────────────────────────── */
(function keepPulsing() {
  // Ensure pulse class elements keep their animation after reflow
  $$('.pulse').forEach(el => {
    el.style.animationPlayState = 'running';
  });
})();
