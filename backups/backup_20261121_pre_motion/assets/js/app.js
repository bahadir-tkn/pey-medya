/* ==========================================================================
   PEY MEDYA — Etkileşim ve 3D Sahne Kontrol Motoru
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COARSE = window.matchMedia('(pointer: coarse)').matches;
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
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
      document.body.style.overflow = open ? 'hidden' : '';
    };

    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    window.matchMedia('(min-width: 960px)').addEventListener('change', () => setOpen(false));
  }

  /* --------------------------------------------------------------------------
     SCROLL REVEAL (3D Yükseliş)
     -------------------------------------------------------------------------- */
  function initReveal() {
    const els = $$('[data-reveal]');
    if (!els.length) return;
    if (REDUCE || !('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    els.forEach(el => io.observe(el));
  }

  /* --------------------------------------------------------------------------
     3D HİZMET ORBİT SAHNESİ (#svcOrbit)
     -------------------------------------------------------------------------- */
  function initServiceOrbit() {
    const root = $('#svcOrbit');
    if (!root) return;
    const btns = $$('[data-svc-btn]', root);
    const cards = $$('[data-svc-card]', root);
    const prevBtn = $('#svcPrev', root);
    const nextBtn = $('#svcNext', root);
    const detailTitle = $('#svcDetailTitle', root);
    const detailDesc = $('#svcDetailDesc', root);
    const detailList = $('#svcDetailList', root);
    const detailLink = $('#svcDetailLink', root);
    const n = cards.length;
    if (!n) return;

    let active = 0;

    function render(idx) {
      active = ((idx % n) + n) % n;
      btns.forEach((b, i) => {
        const on = i === active;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });

      cards.forEach((card, i) => {
        let offset = i - active;
        if (offset > n / 2) offset -= n;
        if (offset < -n / 2) offset += n;
        const abs = Math.abs(offset);
        card.dataset.offset = String(offset);
        card.classList.toggle('is-center', offset === 0);

        const tx = offset * 115;
        const tz = -abs * 155;
        const ry = offset * -24;
        const sc = offset === 0 ? 1 : Math.max(0.7, 1 - abs * 0.14);
        const op = abs > 2 ? 0 : (offset === 0 ? 1 : Math.max(0.28, 0.85 - abs * 0.28));

        card.style.transform = `translate3d(${tx}px, 0, ${tz}px) rotateY(${ry}deg) scale(${sc})`;
        card.style.opacity = String(op);
        card.style.zIndex = String(10 - abs);
        card.style.pointerEvents = abs <= 2 ? 'auto' : 'none';
      });

      const activeBtn = btns[active];
      if (activeBtn) {
        if (detailTitle) detailTitle.textContent = activeBtn.dataset.title || '';
        if (detailDesc) detailDesc.textContent = activeBtn.dataset.desc || '';
        if (detailLink) detailLink.href = activeBtn.dataset.href || 'hizmetler.html';
        if (detailList) {
          const items = (activeBtn.dataset.items || '').split('|').filter(Boolean);
          detailList.innerHTML = items.map(item => `<li>${item}</li>`).join('');
        }
      }
    }

    btns.forEach((btn, i) => btn.addEventListener('click', () => render(i)));
    cards.forEach((card, i) => {
      card.addEventListener('click', (e) => {
        if (i !== active) {
          e.preventDefault();
          e.stopPropagation();
          render(i);
        }
      });
    });
    if (prevBtn) prevBtn.addEventListener('click', () => render(active - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => render(active + 1));

    render(0);
  }

  /* --------------------------------------------------------------------------
     3D FARE TAKİPLİ KART EĞİMİ ([data-tilt-3d])
     -------------------------------------------------------------------------- */
  function initTilt3D() {
    if (COARSE || REDUCE) return;
    $$('[data-tilt-3d]').forEach(el => {
      let rect = null;
      el.addEventListener('pointerenter', () => {
        rect = el.getBoundingClientRect();
        el.style.transition = 'transform .14s ease-out';
      }, { passive: true });

      el.addEventListener('pointermove', (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        const cx = Math.max(-1, Math.min(1, nx));
        const cy = Math.max(-1, Math.min(1, ny));
        el.style.transform = `perspective(1100px) rotateX(${(-cy * 6.5).toFixed(2)}deg) rotateY(${(cx * 7.5).toFixed(2)}deg) translate3d(0, -4px, 10px)`;
        el.style.setProperty('--gx', (50 + cx * 42).toFixed(1) + '%');
        el.style.setProperty('--gy', (50 + cy * 42).toFixed(1) + '%');
      }, { passive: true });

      el.addEventListener('pointerleave', () => {
        rect = null;
        el.style.transition = 'transform .55s cubic-bezier(.16,1,.3,1)';
        el.style.transform = '';
      });
    });
  }

  /* --------------------------------------------------------------------------
     3D COVERFLOW PORTFOLYO ŞERİDİ (#filmstrip)
     -------------------------------------------------------------------------- */
  function initFilmstrip() {
    const strip = $('#filmstrip');
    if (!strip) return;
    const cards = $$('.film-card', strip);
    const prevBtn = $('#filmPrev');
    const nextBtn = $('#filmNext');

    let down = false, startX = 0, startL = 0, moved = false;

    function updatePerspective() {
      if (REDUCE) return;
      const center = strip.scrollLeft + strip.clientWidth / 2;
      cards.forEach(c => {
        const cCenter = c.offsetLeft + c.offsetWidth / 2;
        const norm = Math.max(-1.4, Math.min(1.4, (cCenter - center) / (strip.clientWidth * 0.45)));
        const ry = -norm * 18;
        const tz = -Math.abs(norm) * 58;
        const sc = 1 - Math.abs(norm) * 0.08;
        c.style.transform = `perspective(1200px) translateZ(${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      });
    }

    strip.addEventListener('scroll', () => requestAnimationFrame(updatePerspective), { passive: true });
    window.addEventListener('resize', updatePerspective, { passive: true });
    updatePerspective();

    strip.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false;
      startX = e.clientX; startL = strip.scrollLeft;
      strip.setPointerCapture(e.pointerId);
    });
    strip.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) { moved = true; strip.classList.add('is-dragging'); }
      if (moved) strip.scrollLeft = startL - dx;
    });
    strip.addEventListener('pointerup', () => {
      if (down) {
        down = false;
        setTimeout(() => strip.classList.remove('is-dragging'), 40);
      }
    });
    strip.addEventListener('click', (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);

    if (prevBtn) prevBtn.addEventListener('click', () => strip.scrollBy({ left: -340, behavior: REDUCE ? 'auto' : 'smooth' }));
    if (nextBtn) nextBtn.addEventListener('click', () => strip.scrollBy({ left: 340, behavior: REDUCE ? 'auto' : 'smooth' }));
  }

  /* --------------------------------------------------------------------------
     SEKTÖR VE GALERİ FİLTRELERİ
     -------------------------------------------------------------------------- */
  function initFilters() {
    // Referans sektor filtresi
    const refTabs = $$('#refFilter [data-sector-btn]');
    const refCards = $$('[data-ref-sector]');
    if (refTabs.length && refCards.length) {
      refTabs.forEach(tab => tab.addEventListener('click', () => {
        refTabs.forEach(t => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', String(on));
        });
        const sec = tab.dataset.sectorBtn;
        refCards.forEach(card => {
          const match = sec === 'all' || (card.dataset.refSector || '').includes(sec);
          card.classList.toggle('is-hidden', !match);
        });
      }));
    }

    // Referanslar sayfasi kreatif arsiv filtresi
    const archTabs = $$('#archiveFilter [data-arch-btn]');
    const archCards = $$('[data-arch-cat]');
    if (archTabs.length && archCards.length) {
      archTabs.forEach(tab => tab.addEventListener('click', () => {
        archTabs.forEach(t => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', String(on));
        });
        const cat = tab.dataset.archBtn;
        archCards.forEach(card => {
          const match = cat === 'all' || card.dataset.archCat === cat;
          card.classList.toggle('is-hidden', !match);
        });
      }));
    }
  }

  /* --------------------------------------------------------------------------
     STÜDYO LIGHTBOX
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
        <img class="lb-img" alt="">
        <figcaption class="lb-cap"><b></b><span></span></figcaption>
      </figure>
    `;
    document.body.appendChild(lb);

    const img = $('.lb-img', lb);
    const title = $('.lb-cap b', lb);
    const text = $('.lb-cap span', lb);
    const count = $('.lb-count', lb);
    const closeBtn = $('.lb-close', lb);
    const prevBtn = $('.lb-prev', lb);
    const nextBtn = $('.lb-next', lb);
    let items = [], idx = 0, lastFocus = null;

    const collect = () => $$('[data-lb]').filter(el => !el.classList.contains('is-hidden'));

    function show(i) {
      if (!items.length) return;
      idx = ((i % items.length) + items.length) % items.length;
      const d = items[idx].dataset;
      img.src = d.src || '';
      img.alt = (d.title || 'Pey Medya') + ' — Pey Medya';
      title.textContent = d.title || '';
      text.textContent = d.text || '';
      count.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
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
    prevBtn.addEventListener('click', () => show(idx - 1));
    nextBtn.addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lb-fig')) close();
    });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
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
    const chosen = new Set();
    let goal = '';

    function render() {
      const sv = Array.from(chosen);
      if (outList) {
        outList.innerHTML = sv.length
          ? [...sv, ...(goal ? ['Hedef: ' + goal] : [])].map(v => `<li>${v}</li>`).join('')
          : '<li class="is-empty">Soldan ihtiyacınız olan hizmetleri seçin</li>';
      }
      const msg = sv.length
        ? `Merhaba Pey Medya, ${goal ? goal.toLocaleLowerCase('tr') + ' hedefiyle ' : ''}${trJoin(sv)} konusunda destek almak istiyorum. Detayları görüşebilir miyiz?`
        : 'Hizmet alanlarını ve hedefinizi seçtiğinizde proje mesajınız burada otomatik hazırlanır.';
      if (outText) outText.textContent = msg;

      const q = new URLSearchParams();
      if (sv.length) q.set('hizmet', sv.join('|'));
      if (goal) q.set('hedef', goal);
      if (formBtn) formBtn.href = 'iletisim.html' + (q.toString() ? '?' + q.toString() : '');
      if (mailBtn) mailBtn.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Pey Medya — Proje Talebi')}&body=${encodeURIComponent(msg)}`;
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

    if (instaBtn) {
      instaBtn.addEventListener('click', async () => {
        const msg = outText ? outText.textContent : '';
        try { await navigator.clipboard.writeText(msg); } catch (_) {}
        const prev = instaBtn.innerHTML;
        instaBtn.textContent = 'Mesaj Kopyalandı — Instagram Açılıyor';
        setTimeout(() => { instaBtn.innerHTML = prev; }, 2200);
        window.open(INSTA_URL, '_blank', 'noopener');
      });
    }
    render();
  }

  /* --------------------------------------------------------------------------
     İLETİŞİM FORMU (#contactForm) & SSS AKORDİYON
     -------------------------------------------------------------------------- */
  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;

    const chips = $$('#cfServices .chip');
    const q = new URLSearchParams(location.search);
    (q.get('hizmet') || '').split('|').filter(Boolean).forEach(v => {
      const c = chips.find(x => (x.dataset.v || '').toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr'));
      if (c) c.setAttribute('aria-pressed', 'true');
    });
    const fMsg = $('#fMsg');
    if (q.get('hedef') && fMsg) {
      fMsg.value = `Öncelikli hedefimiz: ${q.get('hedef').toLocaleLowerCase('tr')}. `;
    }

    chips.forEach(c => c.addEventListener('click', () => {
      c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    }));

    const checks = {
      fName: v => v.trim().length >= 2,
      fContact: v => v.trim().length >= 3,
      fMsg: v => v.trim().length >= 5
    };

    Object.keys(checks).forEach(id => {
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
      const svcs = chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.v);

      const body = [
        'Merhaba Pey Medya,', '',
        `Ad Soyad: ${name}`,
        company ? `Marka / Şirket: ${company}` : null,
        `İletişim: ${contact}`,
        svcs.length ? `Hizmetler: ${svcs.join(', ')}` : null,
        '', `Mesaj: ${msg}`
      ].filter(x => x !== null).join('\n');

      const mailBtn = $('#doneMail');
      if (mailBtn) mailBtn.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent('Proje Talebi — ' + name)}&body=${encodeURIComponent(body)}`;

      const instaBtn = $('#doneInsta');
      if (instaBtn) {
        instaBtn.onclick = async () => {
          try { await navigator.clipboard.writeText(body); } catch (_) {}
          instaBtn.textContent = 'Mesaj Kopyalandı — Instagram Açılıyor';
          window.open(INSTA_URL, '_blank', 'noopener');
        };
      }
      form.classList.add('is-done');
    });

    const editBtn = $('#formEdit');
    if (editBtn) editBtn.addEventListener('click', () => form.classList.remove('is-done'));
  }

  function initFaq() {
    const items = $$('.faq-item');
    items.forEach(it => {
      const btn = $('.faq-q', it);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const wasOpen = it.classList.contains('is-open');
        items.forEach(o => {
          o.classList.remove('is-open');
          const b = $('.faq-q', o);
          if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          it.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  function initSubnavSpy() {
    const sub = $('#subnav');
    if (!sub || !('IntersectionObserver' in window)) return;
    const links = $$('a', sub);
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach(l => l.classList.remove('is-active'));
        const a = map.get(en.target.id);
        if (a) a.classList.add('is-active');
      });
    }, { rootMargin: '-32% 0px -58% 0px' });
    $$('[data-spy]').forEach(s => io.observe(s));
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectSprite();
    initNav();
    initReveal();
    initServiceOrbit();
    initTilt3D();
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
