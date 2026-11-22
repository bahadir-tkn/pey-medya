/* ==========================================================================
   PEY MEDYA — Etkileşim ve Bileşen Kontrol Motoru (app.js)
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const INSTA_URL = 'https://www.instagram.com/peymedya/?hl=tr';
  const MAIL_TO = 'iletisim@peymedya.com';

  const ICONS = {
    arrow:     'M5 12h14M13 6l6 6-6 6',
    check:     'M20 6 9 17l-5-5',
    plus:      'M12 5v14M5 12h14',
    x:         'M18 6 6 18M6 6l12 12',
    left:      'm15 18-6-6 6-6',
    right:     'm9 18 6-6-6-6',
    expand:    'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
    mail:      'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
    instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 11.4a4 4 0 1 1-7.9 1.2 4 4 0 0 1 7.9-1.2zM17.5 6.5h.01',
    camera:    'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    zap:       'M13 2 3 14h9l-1 8 10-12h-9l1-8z',
    refresh:   'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    clock:     'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
    layers:    'M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5'
  };

  function injectSprite() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML = Object.entries(ICONS)
      .map(([id, d]) => `<symbol id="i-${id}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`)
      .join('');
    document.body.prepend(svg);
  }

  function setScrollLock(locked) {
    if (typeof window.PEY_SCROLL_LOCK === 'function') {
      window.PEY_SCROLL_LOCK(locked);
    } else {
      document.body.style.overflow = locked ? 'hidden' : '';
    }
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;font-size:16px;opacity:0;';
      document.body.appendChild(ta);
      ta.focus();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function popChip(chip) {
    if (REDUCE || !window.gsap || !chip) return;
    window.gsap.fromTo(chip,
      { scale: 0.94 },
      { scale: 1, duration: 0.35, ease: 'back.out(2.2)', clearProps: 'transform' }
    );
  }

  /* --------------------------------------------------------------------------
     NAVİGASYON VE SCROLL İLERLEME ÇUBUĞU
     -------------------------------------------------------------------------- */
  function initNav() {
    const nav = $('#siteNav');
    const toggle = $('#navToggle');
    const menu = $('#navMenu');
    const prog = $('#scrollProgressFill');

    function onScroll() {
      if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 24);
      if (prog) {
        const d = document.documentElement;
        const max = d.scrollHeight - d.clientHeight;
        prog.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
      }
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!toggle || !menu) return;
    const setOpen = (open) => {
      const wasOpen = menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
      setScrollLock(open);
      if (open && !wasOpen && !REDUCE && window.gsap && window.innerWidth <= 960) {
        const items = Array.from(menu.children);
        window.gsap.killTweensOf(items);
        window.gsap.fromTo(items,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38, stagger: 0.045, delay: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    };

    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    window.matchMedia('(min-width: 960px)').addEventListener('change', () => setOpen(false));
  }

  /* --------------------------------------------------------------------------
     SCROLL REVEAL (Fallback & Motion Kapsayıcı Senkronu)
     -------------------------------------------------------------------------- */
  function initReveal() {
    const els = $$('[data-reveal]');
    if (!els.length) return;
    if (REDUCE || window.PEY_MOTION || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* --------------------------------------------------------------------------
     3D COVERFLOW PORTFOLYO ŞERİDİ (#filmstrip)
     -------------------------------------------------------------------------- */
  function initFilmstrip() {
    const strip = $('#filmstrip');
    if (!strip) return;
    strip.setAttribute('data-lenis-prevent-horizontal', '');

    const cards = $$('.film-card', strip);
    const prevBtn = $('#filmPrev');
    const nextBtn = $('#filmNext');
    const progFill = $('#filmProgressFill');
    const counterEl = $('#filmCounter');

    let down = false, startX = 0, startL = 0, moved = false;
    let lastScrollLeft = strip.scrollLeft;
    let velocityLean = 0;
    let rafHandle = 0;
    let scrollTween = null;
    let targetScrollLeft = strip.scrollLeft;
    const scrollProxy = { x: strip.scrollLeft };

    function stopScrollTween() {
      if (scrollTween) {
        scrollTween.kill();
        scrollTween = null;
      }
      strip.style.scrollSnapType = '';
    }

    function getCardStep() {
      if (cards.length >= 2) {
        const diff = cards[1].offsetLeft - cards[0].offsetLeft;
        if (diff > 0) return diff;
      }
      return (cards[0]?.offsetWidth || 295) + 20;
    }

    function updateProgress() {
      if (!progFill) return;
      const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
      const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, strip.scrollLeft / maxScroll)) : 1;
      progFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    }

    function updatePerspective() {
      updateProgress();
      const compact = window.innerWidth <= 780;
      const center = strip.scrollLeft + strip.clientWidth / 2;
      let closestCard = null;
      let closestDist = Infinity;

      cards.forEach((c) => {
        const cCenter = c.offsetLeft + c.offsetWidth / 2;
        const dist = Math.abs(cCenter - center);
        if (dist < closestDist) {
          closestDist = dist;
          closestCard = c;
        }
        if (!REDUCE) {
          const norm = Math.max(-1.4, Math.min(1.4, (cCenter - center) / Math.max(1, strip.clientWidth * 0.45)));
          const ry = compact ? (-norm * 9 + velocityLean * 0.45) : (-norm * 18 + velocityLean);
          const tz = -Math.abs(norm) * (compact ? 26 : 58);
          const sc = 1 - Math.abs(norm) * (compact ? 0.05 : 0.08);
          c.style.transform = `perspective(1200px) translateZ(${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        }
      });

      cards.forEach((c) => c.classList.toggle('is-center', c === closestCard));
      if (counterEl && cards.length) {
        const aIdx = Math.max(0, cards.indexOf(closestCard));
        counterEl.textContent = `${String(aIdx + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
      }
    }

    function stepDecay() {
      const dx = strip.scrollLeft - lastScrollLeft;
      lastScrollLeft = strip.scrollLeft;
      const targetLean = Math.max(-7, Math.min(7, -dx * 0.22));
      velocityLean += (targetLean - velocityLean) * 0.22;
      updatePerspective();

      if (Math.abs(dx) > 0.2 || Math.abs(velocityLean) > 0.06) {
        rafHandle = requestAnimationFrame(stepDecay);
      } else {
        velocityLean = 0;
        rafHandle = 0;
        updatePerspective();
      }
    }

    function kickPerspective() {
      if (!rafHandle) rafHandle = requestAnimationFrame(stepDecay);
    }

    function animateScrollTo(dest, duration) {
      const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
      targetScrollLeft = Math.max(0, Math.min(maxScroll, dest));
      if (REDUCE || !window.gsap) {
        stopScrollTween();
        strip.scrollLeft = targetScrollLeft;
        updatePerspective();
        return;
      }
      stopScrollTween();
      if (window.innerWidth <= 780) strip.style.scrollSnapType = 'none';
      scrollProxy.x = strip.scrollLeft;
      scrollTween = window.gsap.to(scrollProxy, {
        x: targetScrollLeft,
        duration: typeof duration === 'number' ? duration : 0.65,
        ease: 'power3.out',
        onUpdate: () => {
          strip.scrollLeft = scrollProxy.x;
          kickPerspective();
        },
        onComplete: () => {
          strip.scrollLeft = targetScrollLeft;
          scrollTween = null;
          strip.style.scrollSnapType = '';
          kickPerspective();
        }
      });
    }

    strip.addEventListener('scroll', kickPerspective, { passive: true });
    window.addEventListener('resize', updatePerspective, { passive: true });
    if (window.innerWidth <= 780) strip.scrollLeft = 0;
    updatePerspective();

    strip.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      stopScrollTween();
      down = true; moved = false;
      startX = e.clientX; startL = strip.scrollLeft;
      strip.setPointerCapture(e.pointerId);
    });
    strip.addEventListener('touchstart', stopScrollTween, { passive: true });
    strip.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) { moved = true; strip.classList.add('is-dragging'); }
      if (moved) strip.scrollLeft = startL - dx;
    });
    const releaseDrag = () => {
      if (down) {
        down = false;
        setTimeout(() => strip.classList.remove('is-dragging'), 40);
      }
    };
    strip.addEventListener('pointerup', releaseDrag);
    strip.addEventListener('pointercancel', releaseDrag);
    strip.addEventListener('click', (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);

    const stepBy = (dir) => {
      const base = (scrollTween && scrollTween.isActive()) ? targetScrollLeft : strip.scrollLeft;
      animateScrollTo(base + dir * getCardStep(), 0.65);
    };
    if (prevBtn) prevBtn.addEventListener('click', () => stepBy(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepBy(1));
    strip.addEventListener('wheel', (e) => {
      if (e.shiftKey && e.deltaY !== 0) {
        e.preventDefault();
        const base = (scrollTween && scrollTween.isActive()) ? targetScrollLeft : strip.scrollLeft;
        animateScrollTo(base + e.deltaY, 0.35);
      } else if (Math.abs(e.deltaX) > 0) {
        stopScrollTween();
      }
    }, { passive: false });
  }

  /* --------------------------------------------------------------------------
     SEKTÖR VE GALERİ FİLTRELERİ (GSAP Flip Entegreli)
     -------------------------------------------------------------------------- */
  function initFilters() {
    const applyFilter = (cards, matchFn) => {
      if (typeof window.PEY_FLIP_FILTER === 'function') {
        window.PEY_FLIP_FILTER(cards, matchFn);
      } else {
        cards.forEach((card) => card.classList.toggle('is-hidden', !matchFn(card)));
      }
    };

    const centerPill = (wrap, tab) => {
      if (!wrap || !tab || wrap.scrollWidth <= wrap.clientWidth) return;
      const targetLeft = tab.offsetLeft - (wrap.clientWidth - tab.offsetWidth) / 2;
      wrap.scrollTo({ left: Math.max(0, targetLeft), behavior: REDUCE ? 'auto' : 'smooth' });
    };

    // Referans sektör filtresi
    const refWrap = $('#refFilter');
    const refTabs = $$('#refFilter [data-sector-btn]');
    const refCards = $$('[data-ref-sector]');
    if (refTabs.length && refCards.length) {
      refTabs.forEach((tab) => tab.addEventListener('click', () => {
        refTabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', String(on));
        });
        centerPill(refWrap, tab);
        const sec = tab.dataset.sectorBtn;
        applyFilter(refCards, (card) => sec === 'all' || (card.dataset.refSector || '').includes(sec));
      }));
    }

    // Referanslar sayfası kreatif arşiv filtresi
    const archWrap = $('#archiveFilter');
    const archTabs = $$('#archiveFilter [data-arch-btn]');
    const archCards = $$('[data-arch-cat]');
    if (archTabs.length && archCards.length) {
      archTabs.forEach((tab) => tab.addEventListener('click', () => {
        archTabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', String(on));
        });
        centerPill(archWrap, tab);
        const cat = tab.dataset.archBtn;
        applyFilter(archCards, (card) => cat === 'all' || card.dataset.archCat === cat);
      }));
    }
  }

  /* --------------------------------------------------------------------------
     STÜDYO LIGHTBOX (GSAP Sinematik Geçişli)
     -------------------------------------------------------------------------- */
  function initLightbox() {
    if (!$('[data-lb]')) return;

    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Görsel önizleme');
    lb.innerHTML = `
      <span class="lb-count" aria-hidden="true"></span>
      <button type="button" class="lb-btn lb-close" aria-label="Kapat"><svg class="ico"><use href="#i-x"/></svg></button>
      <button type="button" class="lb-btn lb-prev" aria-label="Önceki"><svg class="ico"><use href="#i-left"/></svg></button>
      <button type="button" class="lb-btn lb-next" aria-label="Sonraki"><svg class="ico"><use href="#i-right"/></svg></button>
      <figure class="lb-fig">
        <div class="lb-corners"><img class="lb-img" alt=""></div>
        <figcaption class="lb-cap"><b></b><span></span><a class="btn btn--cobalt btn--sm lb-cta" href="iletisim.html">Benzer Proje Başlat <svg class="ico"><use href="#i-arrow"/></svg></a></figcaption>
      </figure>
    `;
    document.body.appendChild(lb);

    const fig = $('.lb-fig', lb);
    const img = $('.lb-img', lb);
    const cap = $('.lb-cap', lb);
    const title = $('.lb-cap b', lb);
    const text = $('.lb-cap span', lb);
    const count = $('.lb-count', lb);
    const closeBtn = $('.lb-close', lb);
    const prevBtn = $('.lb-prev', lb);
    const nextBtn = $('.lb-next', lb);
    let items = [], idx = 0, lastFocus = null;

    const collect = () => $$('[data-lb]').filter((el) => !el.classList.contains('is-hidden'));

    function applyContent(i) {
      idx = ((i % items.length) + items.length) % items.length;
      const d = items[idx].dataset;
      img.src = d.src || '';
      img.alt = (d.title || 'Pey Medya') + ' — Pey Medya';
      title.textContent = d.title || '';
      text.textContent = d.text || '';
      count.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    }

    function show(i, dir) {
      if (!items.length) return;
      if (!REDUCE && window.gsap && dir) {
        const targets = [img, cap].filter(Boolean);
        window.gsap.killTweensOf(targets);
        window.gsap.to(targets, FINE ? {
          x: -dir * 22,
          opacity: 0,
          filter: 'blur(4px)',
          duration: 0.16,
          ease: 'power2.in',
          onComplete: () => {
            applyContent(i);
            window.gsap.fromTo(targets,
              { x: dir * 24, opacity: 0, filter: 'blur(4px)' },
              { x: 0, opacity: 1, filter: 'blur(0px)', duration: 0.36, ease: 'power3.out', clearProps: 'transform,opacity,filter' }
            );
          }
        } : {
          x: -dir * 18,
          opacity: 0,
          duration: 0.14,
          ease: 'power2.in',
          onComplete: () => {
            applyContent(i);
            window.gsap.fromTo(targets,
              { x: dir * 20, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' }
            );
          }
        });
      } else {
        applyContent(i);
      }
    }

    function open(el) {
      items = collect();
      idx = Math.max(0, items.indexOf(el));
      lastFocus = document.activeElement;
      applyContent(idx);
      lb.classList.add('is-open');
      setScrollLock(true);
      if (!REDUCE && window.gsap && fig) {
        window.gsap.fromTo(fig,
          FINE ? { scale: 0.94, opacity: 0, filter: 'blur(6px)' } : { scale: 0.94, opacity: 0 },
          FINE
            ? { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.42, ease: 'power3.out', clearProps: 'transform,opacity,filter' }
            : { scale: 1, opacity: 1, duration: 0.32, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
      closeBtn.focus();
    }

    function close() {
      if (fig) {
        fig.style.transform = '';
        fig.style.transition = '';
      }
      lb.style.background = '';
      lb.classList.remove('is-open');
      setScrollLock(false);
      if (lastFocus) lastFocus.focus();
    }

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-lb]');
      if (el) open(el);
    });
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => show(idx - 1, -1));
    nextBtn.addEventListener('click', () => show(idx + 1, 1));
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lb-fig')) close();
    });

    let touchStartX = 0;
    let touchStartY = 0;
    let dragAxis = '';
    lb.addEventListener('touchstart', (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
      dragAxis = '';
    }, { passive: true });
    lb.addEventListener('touchmove', (e) => {
      if (!lb.classList.contains('is-open') || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (!dragAxis && Math.hypot(dx, dy) > 10) {
        if (dy > 0 && dy > Math.abs(dx) * 1.4) dragAxis = 'y';
        else if (Math.abs(dx) > Math.abs(dy) * 1.2) dragAxis = 'x';
      }
      if (dragAxis === 'y' && dy > 0) {
        if (e.cancelable) e.preventDefault();
        if (fig) {
          fig.style.transition = 'none';
          fig.style.transform = `translate3d(0, ${(dy * 0.65).toFixed(1)}px, 0)`;
        }
        lb.style.background = `rgba(11, 18, 40, ${Math.max(0.28, 0.88 - dy / 420).toFixed(3)})`;
      }
    }, { passive: false });
    const endTouch = (e) => {
      lb.style.background = '';
      if (!lb.classList.contains('is-open') || !e.changedTouches || !e.changedTouches.length) {
        if (fig) fig.style.transform = '';
        dragAxis = '';
        return;
      }
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (dragAxis === 'y') {
        if (dy > 90) {
          close();
        } else if (!REDUCE && window.gsap && fig) {
          window.gsap.to(fig, { y: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform' });
        } else if (fig) {
          fig.style.transform = '';
        }
      } else if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        show(dx < 0 ? idx + 1 : idx - 1, dx < 0 ? 1 : -1);
      }
      dragAxis = '';
    };
    lb.addEventListener('touchend', endTouch, { passive: true });
    lb.addEventListener('touchcancel', endTouch, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1, -1);
      else if (e.key === 'ArrowRight') show(idx + 1, 1);
    });
  }

  /* --------------------------------------------------------------------------
     HIZLI BRİEF OLUŞTURUCU (#briefBuilder — Ana Sayfa)
     -------------------------------------------------------------------------- */
  function trJoin(arr) {
    return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' ve ' + arr[arr.length - 1];
  }

  function initBriefBuilder() {
    const svcWrap = $('#bbServices');
    const goalWrap = $('#bbGoals');
    if (!svcWrap || !goalWrap) return;

    const outList = $('#bbList');
    const outText = $('#bbText');
    const formBtn = $('#bbForm');
    const mailBtn = $('#bbMail');
    const instaBtn = $('#bbInsta');
    const countEl = $('#bbCount');
    const clearBtn = $('#bbClear');
    const chosen = new Set();
    let goal = '';
    let currentSendMsg = 'Merhaba Pey Medya, markamız için 360° dijital ajans hizmetleriniz hakkında bilgi almak istiyorum.';

    function render(animate) {
      const sv = Array.from(chosen);
      if (countEl) countEl.textContent = sv.length ? `${sv.length} alan seçildi` : '';
      if (clearBtn) clearBtn.hidden = (sv.length === 0 && !goal);
      if (outList) {
        outList.innerHTML = sv.length
          ? [...sv, ...(goal ? ['Hedef: ' + goal] : [])].map((v) => `<li>${v}</li>`).join('')
          : '<li class="is-empty">Soldan ihtiyacınız olan hizmetleri seçin</li>';
        if (animate && !REDUCE && window.gsap) {
          window.gsap.fromTo($$('li', outList),
            { scale: 0.9, opacity: 0, y: 4 },
            { scale: 1, opacity: 1, y: 0, duration: 0.32, stagger: 0.03, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }
          );
        }
      }
      const displayMsg = sv.length
        ? `Merhaba Pey Medya, ${goal ? goal.toLocaleLowerCase('tr') + ' hedefiyle ' : ''}${trJoin(sv)} konusunda destek almak istiyorum. Detayları görüşebilir miyiz?`
        : 'Hizmet alanlarını ve hedefinizi seçtiğinizde proje mesajınız burada otomatik hazırlanır.';
      currentSendMsg = sv.length
        ? displayMsg
        : (goal
            ? `Merhaba Pey Medya, ${goal.toLocaleLowerCase('tr')} hedefiyle markamız için dijital ajans desteği almak istiyoruz.`
            : 'Merhaba Pey Medya, markamız için 360° dijital ajans hizmetleriniz hakkında bilgi almak istiyorum.');
      if (outText) {
        outText.textContent = displayMsg;
        if (animate && !REDUCE && window.gsap) {
          window.gsap.fromTo(outText,
            { opacity: 0.45, y: 4 },
            { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', clearProps: 'transform,opacity' }
          );
        }
      }

      const q = new URLSearchParams();
      if (sv.length) q.set('hizmet', sv.join('|'));
      if (goal) q.set('hedef', goal);
      if (formBtn) formBtn.href = 'iletisim.html' + (q.toString() ? '?' + q.toString() : '');
      if (mailBtn) mailBtn.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Pey Medya — Proje Talebi')}&body=${encodeURIComponent(currentSendMsg)}`;
    }

    $$('.chip', svcWrap).forEach((c) => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', String(on));
      on ? chosen.add(c.dataset.v) : chosen.delete(c.dataset.v);
      popChip(c);
      render(true);
    }));

    const goals = $$('.chip', goalWrap);
    goals.forEach((c) => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      goals.forEach((g) => g.setAttribute('aria-pressed', 'false'));
      c.setAttribute('aria-pressed', String(on));
      goal = on ? c.dataset.v : '';
      popChip(c);
      render(true);
    }));

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        chosen.clear();
        goal = '';
        $$('.chip', svcWrap).forEach((c) => c.setAttribute('aria-pressed', 'false'));
        goals.forEach((g) => g.setAttribute('aria-pressed', 'false'));
        render(true);
      });
    }

    if (instaBtn) {
      let copyTimer = 0;
      const origHtml = instaBtn.innerHTML;
      instaBtn.addEventListener('click', async () => {
        await copyTextSafe(currentSendMsg);
        clearTimeout(copyTimer);
        instaBtn.textContent = 'Mesaj Kopyalandı — Instagram Açılıyor';
        copyTimer = setTimeout(() => { instaBtn.innerHTML = origHtml; }, 2200);
        window.open(INSTA_URL, '_blank', 'noopener');
      });
    }
    render(false);
  }

  /* --------------------------------------------------------------------------
     İLETİŞİM FORMU (#contactForm) & SSS AKORDİYON
     -------------------------------------------------------------------------- */
  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;

    const chips = $$('#cfServices .chip');
    const q = new URLSearchParams(location.search);
    (q.get('hizmet') || '').split('|').filter(Boolean).forEach((v) => {
      const c = chips.find((x) => (x.dataset.v || '').toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr'));
      if (c) c.setAttribute('aria-pressed', 'true');
    });
    const fMsg = $('#fMsg');
    if (q.get('hedef') && fMsg) {
      fMsg.value = `Öncelikli hedefimiz: ${q.get('hedef').toLocaleLowerCase('tr')}. `;
    }

    chips.forEach((c) => c.addEventListener('click', () => {
      c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
      popChip(c);
    }));

    const checks = {
      fName: (v) => v.trim().length >= 2,
      fContact: (v) => v.trim().length >= 3,
      fMsg: (v) => v.trim().length >= 5
    };

    Object.keys(checks).forEach((id) => {
      const inp = $('#' + id);
      if (inp) inp.addEventListener('input', () => inp.closest('.field')?.classList.remove('has-error'));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstBad = null;
      Object.entries(checks).forEach(([id, fn]) => {
        const inp = $('#' + id);
        if (!inp) return;
        const ok = fn(inp.value);
        inp.closest('.field')?.classList.toggle('has-error', !ok);
        if (!ok && !firstBad) firstBad = inp;
      });
      if (firstBad) { firstBad.focus(); return; }

      const name = ($('#fName')?.value || '').trim();
      const company = ($('#fCompany')?.value || '').trim();
      const contact = ($('#fContact')?.value || '').trim();
      const msg = (fMsg?.value || '').trim();
      const svcs = chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.v);

      const body = [
        'Merhaba Pey Medya,', '',
        `Ad Soyad: ${name}`,
        company ? `Marka / Şirket: ${company}` : null,
        `İletişim: ${contact}`,
        svcs.length ? `Hizmetler: ${svcs.join(', ')}` : null,
        '', `Mesaj: ${msg}`
      ].filter((x) => x !== null).join('\n');

      const previewEl = $('#donePreview');
      if (previewEl) previewEl.textContent = body;

      const mailBtn = $('#doneMail');
      if (mailBtn) mailBtn.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Proje Talebi — ' + name)}&body=${encodeURIComponent(body)}`;

      const instaBtn = $('#doneInsta');
      if (instaBtn) {
        if (!instaBtn.dataset.origHtml) instaBtn.dataset.origHtml = instaBtn.innerHTML;
        clearTimeout(Number(instaBtn.dataset.copyTimer || 0));
        instaBtn.innerHTML = instaBtn.dataset.origHtml;
        instaBtn.onclick = async () => {
          await copyTextSafe(body);
          instaBtn.textContent = 'Mesaj Kopyalandı — Instagram Açılıyor';
          const tid = setTimeout(() => {
            if (instaBtn.dataset.origHtml) instaBtn.innerHTML = instaBtn.dataset.origHtml;
          }, 2200);
          instaBtn.dataset.copyTimer = String(tid);
          window.open(INSTA_URL, '_blank', 'noopener');
        };
      }
      form.classList.add('is-done');
      if (window.innerWidth <= 960) {
        const navH = $('#siteNav')?.offsetHeight || 62;
        if (typeof window.PEY_SCROLL_TO === 'function') {
          window.PEY_SCROLL_TO(form, { offset: -(navH + 16), duration: 0.55 });
        } else {
          form.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
        }
      }

      if (!REDUCE && window.gsap) {
        const badge = $('.ok-badge', form);
        const doneChildren = $$('.form-done > *', form);
        if (badge) {
          window.gsap.fromTo(badge,
            { scale: 0.4, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.52, ease: 'back.out(2.2)', clearProps: 'transform,opacity' }
          );
        }
        if (doneChildren.length) {
          window.gsap.fromTo(doneChildren,
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.48, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
        }
      }
    });

    const editBtn = $('#formEdit');
    if (editBtn) editBtn.addEventListener('click', () => form.classList.remove('is-done'));
  }

  function initFaq() {
    const items = $$('.faq-item');
    items.forEach((it) => {
      const btn = $('.faq-q', it);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const wasOpen = it.classList.contains('is-open');
        items.forEach((o) => {
          o.classList.remove('is-open');
          const b = $('.faq-q', o);
          if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          it.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          if (!REDUCE && window.gsap) {
            const ansP = it.querySelector('.faq-a p');
            if (ansP) {
              window.gsap.fromTo(ansP,
                { y: 6, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out', clearProps: 'transform,opacity' }
              );
            }
          }
        }
      });
    });
  }

  function initSubnavSpy() {
    const sub = $('#subnav');
    if (!sub) return;
    const subInner = $('.subnav-inner', sub);
    const links = $$('a', sub);

    links.forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href') || '';
        if (!href.startsWith('#')) return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const navH = $('#siteNav')?.offsetHeight || 72;
        const subH = sub.offsetHeight || 56;
        const offset = window.innerWidth <= 960 ? -(navH + subH + 12) : -136;
        if (typeof window.PEY_SCROLL_TO === 'function') {
          window.PEY_SCROLL_TO(target, { offset });
        } else {
          const top = target.getBoundingClientRect().top + window.scrollY + offset;
          window.scrollTo({ top: Math.max(0, top), behavior: REDUCE ? 'auto' : 'smooth' });
        }
      });
    });

    if (!('IntersectionObserver' in window)) return;
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => l.classList.remove('is-active'));
        const a = map.get(en.target.id);
        if (a) {
          a.classList.add('is-active');
          if (subInner && subInner.scrollWidth > subInner.clientWidth) {
            const left = a.offsetLeft - (subInner.clientWidth - a.offsetWidth) / 2;
            subInner.scrollTo({ left: Math.max(0, left), behavior: REDUCE ? 'auto' : 'smooth' });
          }
        }
      });
    }, { rootMargin: '-32% 0px -58% 0px' });
    $$('[data-spy]').forEach((s) => io.observe(s));
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectSprite();
    initNav();
    initReveal();
    initFilmstrip();
    initFilters();
    initLightbox();
    initBriefBuilder();
    initContactForm();
    initFaq();
    initSubnavSpy();

    const y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
