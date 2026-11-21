/* ==========================================================================
   PEY MEDYA — Sinematik Kamera / Stüdyo Hareket Motoru (motion.js)
   GSAP 3.15 (ScrollTrigger, SplitText, Flip) + Lenis 1.3
   ========================================================================== */
(function () {
  'use strict';

  const REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const gsap = window.gsap || null;
  const ScrollTrigger = window.ScrollTrigger || null;
  const SplitText = window.SplitText || null;
  const Flip = window.Flip || null;
  const LenisCtor = window.Lenis || null;

  if (gsap) {
    const plugins = [ScrollTrigger, SplitText, Flip].filter(Boolean);
    if (plugins.length) gsap.registerPlugin(...plugins);
  }

  function safeSessionGet(key) {
    try { return window.sessionStorage.getItem(key); } catch (_) { return null; }
  }
  function safeSessionSet(key, val) {
    try { window.sessionStorage.setItem(key, val); } catch (_) {}
  }
  function safeSessionRemove(key) {
    try { window.sessionStorage.removeItem(key); } catch (_) {}
  }

  /* --------------------------------------------------------------------------
     1. LENIS ATALETLİ KAYDIRMA + GSAP TICKER SENKRONİZASYONU
     -------------------------------------------------------------------------- */
  let lenis = null;
  let scrollVelocity = 0;

  if (!REDUCE && LenisCtor) {
    try {
      lenis = new LenisCtor({
        lerp: 0.085,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.35,
        smoothWheel: true
      });
      if (ScrollTrigger) {
        lenis.on('scroll', () => {
          ScrollTrigger.update();
        });
      }
      lenis.on('scroll', (e) => {
        scrollVelocity = e && typeof e.velocity === 'number' ? e.velocity : 0;
      });
      if (gsap) {
        gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);
      } else {
        const rafLoop = (t) => {
          lenis.raf(t);
          requestAnimationFrame(rafLoop);
        };
        requestAnimationFrame(rafLoop);
      }
    } catch (_) {
      lenis = null;
    }
  }

  window.PEY_SCROLL_TO = function (target, opts) {
    const o = opts || {};
    const offset = typeof o.offset === 'number' ? o.offset : 0;
    const immediate = Boolean(o.immediate) || REDUCE;

    if (lenis && !REDUCE) {
      lenis.scrollTo(target, {
        duration: immediate ? 0 : (typeof o.duration === 'number' ? o.duration : 1.05),
        immediate,
        offset
      });
      return;
    }

    let top = 0;
    if (typeof target === 'number') {
      top = target + offset;
    } else if (typeof target === 'string') {
      const el = document.querySelector(target);
      if (!el) return;
      top = el.getBoundingClientRect().top + window.scrollY + offset;
    } else if (target && target.getBoundingClientRect) {
      top = target.getBoundingClientRect().top + window.scrollY + offset;
    }
    window.scrollTo({
      top: Math.max(0, top),
      behavior: immediate ? 'auto' : 'smooth'
    });
  };

  window.PEY_SCROLL_LOCK = function (locked) {
    const on = Boolean(locked);
    document.body.style.overflow = on ? 'hidden' : '';
    if (lenis) {
      if (on) lenis.stop();
      else lenis.start();
    }
  };

  /* --------------------------------------------------------------------------
     2. İRİS / DİYAFRAM STÜDYO PRELOADER (#studioPreloader)
     -------------------------------------------------------------------------- */
  const preloader = document.getElementById('studioPreloader');
  let preloaderDismissed = !document.documentElement.classList.contains('has-preloader');
  let preloaderTimer = 0;
  let preloaderMinTimer = 0;

  function firePreloaderDone() {
    if (window.__PEY_PRELOADER_DONE) return;
    window.__PEY_PRELOADER_DONE = true;
    window.dispatchEvent(new CustomEvent('pey:preloader-done'));
  }

  function dismissPreloader(immediate) {
    clearTimeout(preloaderTimer);
    clearTimeout(preloaderMinTimer);

    if (preloaderDismissed) {
      if (preloader) preloader.style.display = 'none';
      document.documentElement.classList.remove('has-preloader');
      firePreloaderDone();
      return;
    }
    preloaderDismissed = true;
    safeSessionSet('pey_intro_seen', '1');

    if (immediate || REDUCE || !preloader || !gsap) {
      if (preloader) preloader.style.display = 'none';
      document.documentElement.classList.remove('has-preloader');
      firePreloaderDone();
      return;
    }

    const blades = document.getElementById('apertureBlades');
    const pct = document.getElementById('preloaderPct');
    const fstop = document.getElementById('preloaderFstop');
    if (pct) pct.textContent = '100%';
    if (fstop) fstop.textContent = 'f/1.4';

    const tl = gsap.timeline({
      onComplete: () => {
        preloader.style.display = 'none';
        document.documentElement.classList.remove('has-preloader');
        firePreloaderDone();
      }
    });

    if (blades) {
      tl.to(blades, {
        scale: 2.6,
        rotation: 65,
        opacity: 0,
        transformOrigin: '50% 50%',
        duration: 0.62,
        ease: 'power3.inOut'
      }, 0);
    }
    tl.to('.preloader-inner', {
      scale: 1.06,
      opacity: 0,
      duration: 0.42,
      ease: 'power2.in'
    }, 0.14);
    tl.to(preloader, {
      opacity: 0,
      duration: 0.34,
      ease: 'power2.out'
    }, 0.28);
  }

  function initPreloader() {
    if (!preloader) {
      document.documentElement.classList.remove('has-preloader');
      firePreloaderDone();
      return;
    }
    if (REDUCE || !document.documentElement.classList.contains('has-preloader')) {
      preloader.style.display = 'none';
      document.documentElement.classList.remove('has-preloader');
      preloaderDismissed = true;
      firePreloaderDone();
      return;
    }

    const blades = document.getElementById('apertureBlades');
    const fstopEl = document.getElementById('preloaderFstop');
    const pctEl = document.getElementById('preloaderPct');
    const startTs = performance.now();
    const fstops = ['f/1.2', 'f/2.0', 'f/2.8', 'f/5.6', 'f/8.0'];

    if (gsap && blades) {
      gsap.fromTo(blades,
        { rotation: -24, scale: 0.88, transformOrigin: '50% 50%' },
        { rotation: 18, scale: 1.02, duration: 0.9, ease: 'power2.inOut', repeat: -1, yoyo: true }
      );
    }

    const counterProxy = { p: 0 };
    if (gsap && (pctEl || fstopEl)) {
      gsap.to(counterProxy, {
        p: 96,
        duration: 0.95,
        ease: 'power2.out',
        onUpdate: () => {
          const val = Math.round(counterProxy.p);
          if (pctEl) pctEl.textContent = String(val).padStart(2, '0') + '%';
          if (fstopEl) {
            const idx = Math.min(fstops.length - 1, Math.floor((val / 100) * fstops.length));
            fstopEl.textContent = fstops[idx];
          }
        }
      });
    }

    const tryDismiss = () => {
      if (preloaderDismissed) return;
      const elapsed = performance.now() - startTs;
      const wait = Math.max(0, 220 - elapsed);
      clearTimeout(preloaderMinTimer);
      preloaderMinTimer = setTimeout(() => dismissPreloader(false), wait);
    };

    if (window.__PEY_CAMERA_READY) {
      tryDismiss();
    } else {
      window.addEventListener('pey:camera-ready', tryDismiss, { once: true });
    }
    preloaderTimer = setTimeout(() => dismissPreloader(false), 680);
  }

  /* --------------------------------------------------------------------------
     3. SAYFALAR ARASI DEKLANŞÖR PERDE GEÇİŞLERİ (.shutter-curtain)
     -------------------------------------------------------------------------- */
  const shutterCurtain = document.getElementById('shutterCurtain');
  const shutterTop = shutterCurtain ? shutterCurtain.querySelector('.shutter-blade--top') : null;
  const shutterBot = shutterCurtain ? shutterCurtain.querySelector('.shutter-blade--bot') : null;
  const shutterSlit = shutterCurtain ? shutterCurtain.querySelector('.shutter-slit') : null;
  let isNavigating = false;

  function resetShutter() {
    isNavigating = false;
    document.documentElement.classList.remove('has-shutter-enter');
    safeSessionRemove('pey_shutter_nav');
    if (!shutterCurtain) return;
    if (gsap) {
      gsap.killTweensOf([shutterCurtain, shutterTop, shutterBot, shutterSlit].filter(Boolean));
      if (shutterTop) gsap.set(shutterTop, { yPercent: -100, clearProps: 'transform' });
      if (shutterBot) gsap.set(shutterBot, { yPercent: 100, clearProps: 'transform' });
      if (shutterSlit) gsap.set(shutterSlit, { opacity: 0, clearProps: 'opacity,transform' });
    } else {
      if (shutterTop) shutterTop.style.transform = '';
      if (shutterBot) shutterBot.style.transform = '';
      if (shutterSlit) shutterSlit.style.opacity = '0';
    }
    shutterCurtain.style.pointerEvents = 'none';
  }

  function initShutterTransitions() {
    if (!shutterCurtain || !shutterTop || !shutterBot) {
      document.documentElement.classList.remove('has-shutter-enter');
      safeSessionRemove('pey_shutter_nav');
      return;
    }

    const hadEnter = document.documentElement.classList.contains('has-shutter-enter')
      && !document.documentElement.classList.contains('has-preloader');

    if (hadEnter && !REDUCE && gsap) {
      shutterCurtain.style.pointerEvents = 'auto';
      gsap.set(shutterTop, { yPercent: 0 });
      gsap.set(shutterBot, { yPercent: 0 });
      if (shutterSlit) gsap.set(shutterSlit, { opacity: 0.9 });

      const tl = gsap.timeline({ onComplete: resetShutter });
      tl.to(shutterTop, { yPercent: -100, duration: 0.48, ease: 'power4.inOut' }, 0);
      tl.to(shutterBot, { yPercent: 100, duration: 0.48, ease: 'power4.inOut' }, 0);
      if (shutterSlit) {
        tl.to(shutterSlit, { opacity: 0, scaleY: 2.2, duration: 0.36, ease: 'power2.out' }, 0.06);
      }
    } else {
      resetShutter();
    }

    window.addEventListener('pageshow', resetShutter);

    document.addEventListener('click', (e) => {
      if (isNavigating) return;
      const a = e.target.closest('a[href]');
      if (!a) return;

      const rawHref = a.getAttribute('href') || '';
      if (!rawHref) return;

      // Aynı sayfa çapa linkleri -> Lenis smooth scroll
      if (rawHref.startsWith('#')) {
        if (rawHref === '#') return;
        const targetEl = document.querySelector(rawHref);
        if (targetEl) {
          e.preventDefault();
          window.PEY_SCROLL_TO(targetEl, { offset: -84 });
          try { window.history.pushState(null, '', rawHref); } catch (_) {}
        }
        return;
      }

      if (REDUCE || !gsap) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.hasAttribute('download') || a.target === '_blank') return;
      if (/^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

      let destUrl;
      try {
        destUrl = new URL(a.href, window.location.href);
      } catch (_) {
        return;
      }

      const proto = window.location.protocol;
      if (proto === 'http:' || proto === 'https:') {
        if (destUrl.origin !== window.location.origin) return;
      } else if (destUrl.protocol !== proto) {
        return;
      }

      if (destUrl.pathname === window.location.pathname && destUrl.search === window.location.search) {
        if (destUrl.hash) {
          const hashEl = document.querySelector(destUrl.hash);
          if (hashEl) {
            e.preventDefault();
            window.PEY_SCROLL_TO(hashEl, { offset: -84 });
          }
        }
        return;
      }

      e.preventDefault();
      isNavigating = true;
      safeSessionSet('pey_shutter_nav', '1');
      shutterCurtain.style.pointerEvents = 'auto';

      const tl = gsap.timeline({
        onComplete: () => {
          window.location.href = a.href;
        }
      });
      tl.fromTo(shutterTop, { yPercent: -100 }, { yPercent: 0, duration: 0.34, ease: 'power4.inOut' }, 0);
      tl.fromTo(shutterBot, { yPercent: 100 }, { yPercent: 0, duration: 0.34, ease: 'power4.inOut' }, 0);
      if (shutterSlit) {
        tl.fromTo(shutterSlit, { opacity: 0, scaleY: 1 }, { opacity: 1, duration: 0.22, ease: 'power2.in' }, 0.10);
      }
    });
  }

  /* --------------------------------------------------------------------------
     4. VİZÖR TELEMETRİ & KÖŞE ÇERÇEVELERİ
     -------------------------------------------------------------------------- */
  const CHAPTER_META = [
    'SAHNE 01 · VİZYON · 35MM',
    'SAHNE 02 · PRODÜKSİYON · 50MM',
    'SAHNE 03 · STRATEJİ · 85MM',
    'SAHNE 04 · PEYDERPEY · 24MM',
    'SAHNE 05 · 360° EKOSİSTEM'
  ];

  function setChapterMeta(chIdx) {
    const metaEl = document.getElementById('vfMeta');
    if (metaEl && CHAPTER_META[chIdx]) {
      metaEl.textContent = CHAPTER_META[chIdx];
    }
  }

  function pulseViewfinder() {
    if (REDUCE || !gsap) return;
    const brackets = document.querySelectorAll('.vf-corners i');
    if (!brackets.length) return;
    gsap.fromTo(brackets,
      { scale: 1.24, borderColor: '#DFC79F' },
      { scale: 1, borderColor: 'rgba(223, 199, 159, 0.34)', duration: 0.55, ease: 'power3.out', clearProps: 'transform,borderColor' }
    );
  }

  function initViewfinderChrome() {
    const tcEl = document.getElementById('vfTimecode');
    const track = document.getElementById('scrollyTrack');
    if (!tcEl || !track || REDUCE) return;

    let frames = 0;
    let inView = true;
    let timer = 0;

    function formatTC(totalFrames) {
      const f = totalFrames % 24;
      const totalSec = Math.floor(totalFrames / 24);
      const s = totalSec % 60;
      const m = Math.floor(totalSec / 60) % 60;
      const h = Math.floor(totalSec / 3600) % 24;
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
    }

    function startTC() {
      if (timer || !inView || document.hidden) return;
      timer = setInterval(() => {
        if (!inView || document.hidden) return;
        frames = (frames + 1) % (24 * 3600);
        tcEl.textContent = formatTC(frames);
      }, 1000 / 12);
    }

    function stopTC() {
      if (timer) {
        clearInterval(timer);
        timer = 0;
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) startTC();
        else stopTC();
      }, { threshold: 0.01 }).observe(track);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTC();
      else startTC();
    });
    startTC();
  }

  /* --------------------------------------------------------------------------
     5. KİNETİK MASKELİ BAŞLIKLAR (SplitText) & FOCUS-PULL REVEAL
     -------------------------------------------------------------------------- */
  function initTypographyAndReveals() {
    const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
    // GSAP alt bileşenleri ayrı yönettiği için kapsayıcı [data-reveal] kilidini kaldır
    revealEls.forEach((el) => el.classList.add('is-in'));

    if (REDUCE || !gsap || !ScrollTrigger) {
      document.querySelectorAll('.eyebrow').forEach((el) => el.classList.add('is-drawn'));
      return;
    }

    // Sayfa üstü (Subpage Hero) girişi hemen çalışır
    const subHero = document.querySelector('.subpage-hero');
    if (subHero) {
      const ey = subHero.querySelector('.eyebrow');
      const lead = subHero.querySelector('.lead');
      const tags = Array.from(subHero.querySelectorAll('.scope-tag'));
      if (ey) ey.classList.add('is-drawn');
      if (lead) {
        gsap.from(lead, {
          y: 18,
          opacity: 0,
          filter: 'blur(5px)',
          duration: 0.72,
          delay: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity,filter'
        });
      }
      if (tags.length) {
        gsap.from(tags, {
          y: 12,
          opacity: 0,
          duration: 0.55,
          stagger: 0.025,
          delay: 0.22,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        });
      }
    }

    // Alt bölüm eyebrow çizgi animasyonu
    document.querySelectorAll('.eyebrow').forEach((ey) => {
      if (subHero && subHero.contains(ey)) return;
      if (ey.getBoundingClientRect().top < window.innerHeight + 40) {
        ey.classList.add('is-drawn');
        return;
      }
      ScrollTrigger.create({
        trigger: ey,
        start: 'top 103%',
        once: true,
        onEnter: () => ey.classList.add('is-drawn')
      });
    });

    // Focus-pull içerik girişleri
    const focusTargets = Array.from(document.querySelectorAll(
      '.section-head .lead, .section-head .btn, .section-head .chapter-actions, ' +
      '.hz-copy .lead, .hz-copy .btn, .brief-group, .brief-card, .form-box, .filter-pills'
    ));
    focusTargets.forEach((el) => {
      const inViewNow = el.getBoundingClientRect().top < window.innerHeight + 40;
      gsap.from(el, {
        y: 20,
        opacity: 0,
        filter: 'blur(4px)',
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity,filter',
        ...(inViewNow ? {} : {
          scrollTrigger: {
            trigger: el,
            start: 'top 103%',
            once: true
          }
        })
      });
    });

    // Hizmet madde listeleri kademeli girişi
    document.querySelectorAll('.hz-copy .check-list').forEach((list) => {
      const items = Array.from(list.querySelectorAll('li'));
      if (!items.length) return;
      const inViewNow = list.getBoundingClientRect().top < window.innerHeight + 40;
      gsap.from(items, {
        x: -14,
        opacity: 0,
        duration: 0.52,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        ...(inViewNow ? {} : {
          scrollTrigger: {
            trigger: list,
            start: 'top 103%',
            once: true
          }
        })
      });
    });

    // Kart ızgaraları toplu kademeli odaklanma
    const batchTargets = Array.from(document.querySelectorAll('.ref-card, .gallery-card, .channel-card, .faq-item, .discipline-card, .process-step, .impact-item'));
    if (batchTargets.length) {
      gsap.set(batchTargets, { opacity: 0, y: 28, scale: 0.97, filter: 'blur(5px)' });
      ScrollTrigger.batch(batchTargets, {
        start: 'top 99%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            y: 0,
            opacity: 1,
            scale: 1,
            filter: 'blur(0px)',
            duration: 0.68,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter'
          });
        }
      });
    }

    const procLine = document.querySelector('.process-line-fill');
    if (procLine) {
      gsap.fromTo(procLine,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: procLine.closest('.process-timeline') || procLine,
            start: 'top 92%',
            end: 'bottom 55%',
            scrub: true
          }
        }
      );
    }

    // SplitText ile maskeli satır açılışları (fontlar hazır olduğunda veya 180ms içinde)
    const fontWait = Promise.race([
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 180))
    ]);

    fontWait.then(() => {
      if (!SplitText) return;

      const heroH1 = document.querySelector('.subpage-hero .h1');
      if (heroH1) {
        try {
          SplitText.create(heroH1, {
            type: 'lines',
            mask: 'lines',
            linesClass: 'split-line',
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 112,
                opacity: 0,
                duration: 0.72,
                stagger: 0.075,
                ease: 'power4.out',
                clearProps: 'transform,opacity'
              });
            }
          });
        } catch (_) {}
      }

      document.querySelectorAll('.section-head .h2, .hz-copy h2').forEach((heading) => {
        try {
          const inViewNow = heading.getBoundingClientRect().top < window.innerHeight + 60;
          SplitText.create(heading, {
            type: 'lines',
            mask: 'lines',
            linesClass: 'split-line',
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 112,
                opacity: 0,
                duration: 0.72,
                stagger: 0.08,
                ease: 'power4.out',
                clearProps: 'transform,opacity',
                ...(inViewNow ? {} : {
                  scrollTrigger: {
                    trigger: heading,
                    start: 'top 103%',
                    once: true
                  }
                })
              });
            }
          });
        } catch (_) {}
      });

      ScrollTrigger.refresh();
    });
  }

  /* --------------------------------------------------------------------------
     6. DEKLANŞÖR PERDE GÖRSEL AÇILIŞLARI & SCRUBBED PARALLAX
     -------------------------------------------------------------------------- */
  function initImageRevealsAndParallax() {
    if (REDUCE || !gsap || !ScrollTrigger) return;

    document.querySelectorAll('.hz-frame').forEach((frame) => {
      const img = frame.querySelector('img');
      gsap.fromTo(frame,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.95,
          ease: 'power4.inOut',
          clearProps: 'clipPath',
          scrollTrigger: {
            trigger: frame,
            start: 'top 90%',
            once: true
          }
        }
      );

      if (img) {
        gsap.from(img, {
          scale: 1.14,
          duration: 1.05,
          ease: 'power3.out',
          clearProps: 'scale',
          scrollTrigger: {
            trigger: frame,
            start: 'top 90%',
            once: true
          }
        });

        gsap.fromTo(img,
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        );
      }
    });

    document.querySelectorAll('.ref-media img').forEach((img) => {
      const card = img.closest('.ref-card') || img;
      gsap.fromTo(img,
        { yPercent: -2 },
        {
          yPercent: 2,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    });
  }

  /* --------------------------------------------------------------------------
     7. KİNETİK STÜDYO MARQUEE ŞERİDİ (.studio-marquee)
     -------------------------------------------------------------------------- */
  function initStudioMarquee() {
    const marquee = document.querySelector('.studio-marquee');
    const track = marquee ? marquee.querySelector('.marquee-track') : null;
    if (!marquee || !track || REDUCE || !gsap) return;

    const tween = gsap.to(track, {
      xPercent: -50,
      duration: 34,
      ease: 'none',
      repeat: -1
    });

    if (ScrollTrigger) {
      ScrollTrigger.create({
        trigger: marquee,
        start: 'top bottom',
        end: 'bottom top',
        onEnter: () => tween.play(),
        onLeave: () => tween.pause(),
        onEnterBack: () => tween.play(),
        onLeaveBack: () => tween.pause()
      });
    }

    if (lenis) {
      let decayTween = null;
      lenis.on('scroll', (e) => {
        const vel = e && typeof e.velocity === 'number' ? e.velocity : scrollVelocity;
        const boost = 1 + Math.min(2.5, Math.abs(vel) * 0.08);
        tween.timeScale(boost);
        if (decayTween) decayTween.kill();
        decayTween = gsap.to(tween, {
          timeScale: 1,
          duration: 0.65,
          ease: 'power2.out'
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
     8. TÜRKÇE METRİK SAYAÇLARI (.ref-reach)
     -------------------------------------------------------------------------- */
  function initMetricCounters() {
    const els = Array.from(document.querySelectorAll('.ref-reach, .impact-val'));
    if (!els.length || REDUCE || !gsap || !ScrollTrigger) return;

    els.forEach((el) => {
      const origText = (el.textContent || '').trim();
      const m = origText.match(/^([\d.,]+)(.*)$/);
      if (!m) return;

      const numPart = m[1];
      const suffix = m[2] || '';
      let decimals = 0;
      let useThousands = false;
      let decSep = ',';
      let val = 0;

      if (numPart.includes(',')) {
        const parts = numPart.split(',');
        decimals = parts[1] ? parts[1].length : 0;
        const cleanInt = parts[0].replace(/\./g, '');
        val = parseFloat(`${cleanInt}.${parts[1] || '0'}`);
        decSep = ',';
      } else if (/^\d{1,3}(\.\d{3})+$/.test(numPart)) {
        useThousands = true;
        val = parseInt(numPart.replace(/\./g, ''), 10);
      } else {
        val = parseFloat(numPart);
      }

      if (!Number.isFinite(val) || val <= 0) return;

      const proxy = { n: 0 };
      gsap.to(proxy, {
        n: val,
        duration: 1.25,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 97%',
          once: true
        },
        onUpdate: () => {
          let formatted;
          if (decimals > 0) {
            formatted = proxy.n.toFixed(decimals).replace('.', decSep);
          } else if (useThousands) {
            formatted = Math.round(proxy.n).toLocaleString('tr-TR');
          } else {
            formatted = String(Math.round(proxy.n));
          }
          el.textContent = formatted + suffix;
        },
        onComplete: () => {
          el.textContent = origText;
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     9. GSAP FLIP ANİMASYONLU SEKTÖR / ARŞİV FİLTRELEME
     -------------------------------------------------------------------------- */
  window.PEY_FLIP_FILTER = function (cardsNodeList, matchFn) {
    const cards = Array.from(cardsNodeList || []);
    if (!cards.length) return;

    if (REDUCE || !Flip || !gsap) {
      cards.forEach((card) => card.classList.toggle('is-hidden', !matchFn(card)));
      return;
    }

    gsap.killTweensOf(cards);
    cards.forEach((card) => {
      if (!card.classList.contains('is-hidden')) {
        gsap.set(card, { opacity: 1, filter: 'none', clearProps: 'transform' });
      }
    });

    const state = Flip.getState(cards);
    cards.forEach((card) => {
      card.classList.toggle('is-hidden', !matchFn(card));
    });

    Flip.from(state, {
      duration: 0.52,
      ease: 'power3.inOut',
      stagger: 0.025,
      scale: true,
      absoluteOnLeave: true,
      onEnter: (els) => gsap.fromTo(els,
        { opacity: 0, scale: 0.92, filter: 'blur(6px)' },
        { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.42, ease: 'power3.out', clearProps: 'filter,transform,opacity' }
      ),
      onLeave: (els) => gsap.to(els,
        { opacity: 0, scale: 0.92, duration: 0.24, ease: 'power2.in' }
      ),
      onComplete: () => {
        gsap.set(cards, { clearProps: 'transform,filter,opacity' });
        if (ScrollTrigger) ScrollTrigger.refresh();
      }
    });
  };

  /* --------------------------------------------------------------------------
     10. 3D OPTİK KART EĞİMİ + SOFTBOX PARLAMASI
     -------------------------------------------------------------------------- */
  function initOpticalTilt() {
    if (!FINE || REDUCE || !gsap) return;

    document.querySelectorAll('.ref-card, .hz-frame, .gallery-card, .discipline-card').forEach((el) => {
      const qRX = gsap.quickTo(el, 'rotateX', { duration: 0.35, ease: 'power2.out' });
      const qRY = gsap.quickTo(el, 'rotateY', { duration: 0.35, ease: 'power2.out' });
      const maxDeg = el.classList.contains('discipline-card') ? 2.8 : 3.2;
      let rect = null;

      gsap.set(el, { transformPerspective: 1100, transformStyle: 'preserve-3d' });

      el.addEventListener('pointerenter', () => {
        rect = el.getBoundingClientRect();
        gsap.set(el, { transformPerspective: 1100 });
      }, { passive: true });

      el.addEventListener('pointermove', (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        const nx = (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2);
        const ny = (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2);
        const cx = Math.max(-1, Math.min(1, nx));
        const cy = Math.max(-1, Math.min(1, ny));

        qRX(-cy * maxDeg);
        qRY(cx * maxDeg);
        el.style.setProperty('--gx', (50 + cx * 42).toFixed(1) + '%');
        el.style.setProperty('--gy', (50 + cy * 42).toFixed(1) + '%');
      }, { passive: true });

      el.addEventListener('pointerleave', () => {
        rect = null;
        qRX(0);
        qRY(0);
        el.style.setProperty('--gx', '50%');
        el.style.setProperty('--gy', '50%');
        gsap.to(el, {
          rotateX: 0,
          rotateY: 0,
          duration: 0.5,
          ease: 'power3.out',
          onComplete: () => gsap.set(el, { clearProps: 'rotateX,rotateY' })
        });
      });
    });

    // Brief & İletişim formlarında eğim olmadan yumuşak ışık takibi
    document.querySelectorAll('.brief-card, .form-box').forEach((el) => {
      let rect = null;
      el.addEventListener('pointerenter', () => {
        rect = el.getBoundingClientRect();
      }, { passive: true });
      el.addEventListener('pointermove', (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        const cx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2)));
        const cy = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2)));
        el.style.setProperty('--gx', (50 + cx * 42).toFixed(1) + '%');
        el.style.setProperty('--gy', (50 + cy * 42).toFixed(1) + '%');
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        rect = null;
        el.style.setProperty('--gx', '50%');
        el.style.setProperty('--gy', '50%');
      }, { passive: true });
    });
  }

  /* --------------------------------------------------------------------------
     11. MANYETİK HASSAS KONTROLLER
     -------------------------------------------------------------------------- */
  function initMagnetics() {
    if (!FINE || REDUCE || !gsap) return;

    document.querySelectorAll('.btn, .circle-arrow, .hud-pill, .hud-nav-btn, .footer-social a').forEach((el) => {
      const qX = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power2.out' });
      const qY = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power2.out' });
      let rect = null;

      el.addEventListener('pointerenter', () => {
        rect = el.getBoundingClientRect();
      }, { passive: true });

      el.addEventListener('pointermove', (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        const nx = (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2);
        const ny = (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2);
        qX(Math.max(-1, Math.min(1, nx)) * 6);
        qY(Math.max(-1, Math.min(1, ny)) * 6);
      }, { passive: true });

      el.addEventListener('pointerleave', () => {
        rect = null;
        gsap.to(el, {
          x: 0,
          y: 0,
          duration: 0.6,
          ease: 'elastic.out(1, 0.45)',
          clearProps: 'transform'
        });
      });
    });
  }

  /* --------------------------------------------------------------------------
     12. ÖZEL VİZÖR İMLECİ (.vf-cursor)
     -------------------------------------------------------------------------- */
  function initViewfinderCursor() {
    if (!FINE || REDUCE || !gsap) return;

    const cursor = document.createElement('div');
    cursor.className = 'vf-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<div class="vf-cursor-ring"><i></i><i></i><i></i><i></i></div><span class="vf-cursor-label"></span>';
    document.body.appendChild(cursor);

    const labelEl = cursor.querySelector('.vf-cursor-label');
    gsap.set(cursor, { xPercent: -50, yPercent: -50, x: -120, y: -120 });

    const qX = gsap.quickTo(cursor, 'x', { duration: 0.18, ease: 'power3.out' });
    const qY = gsap.quickTo(cursor, 'y', { duration: 0.18, ease: 'power3.out' });

    function setState(mode, labelText) {
      cursor.classList.toggle('is-hidden', mode === 'hidden');
      cursor.classList.toggle('is-lock', mode === 'lock');
      cursor.classList.toggle('is-label', Boolean(labelText));
      if (labelEl) labelEl.textContent = labelText || '';
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      cursor.classList.add('is-active');
      qX(e.clientX);
      qY(e.clientY);

      const t = e.target;
      if (!t || !t.closest) {
        setState('', '');
        return;
      }

      if (t.closest('input, textarea, select')) {
        setState('hidden', '');
      } else if (t.closest('[data-lb]')) {
        setState('lock', 'İNCELE');
      } else if (t.closest('#worldCanvas, #subpage3dCanvas')) {
        const cvs = t.closest('#worldCanvas, #subpage3dCanvas');
        if (cvs && cvs.dataset.camHover === '1') {
          setState('lock', 'DEKLANŞÖR');
        } else {
          setState('', '');
        }
      } else if (t.closest('#filmstrip')) {
        setState('lock', 'SÜRÜKLE');
      } else if (t.closest('.btn, .nav-link, .chip, .filter-pill, .hud-dot, .hud-pill, .hud-nav-btn, .circle-arrow, .channel-card, .faq-q, .subnav-inner a')) {
        setState('lock', '');
      } else {
        setState('', '');
      }
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      cursor.classList.remove('is-active');
    });
  }

  /* --------------------------------------------------------------------------
     BAŞLATMA & GENEL API
     -------------------------------------------------------------------------- */
  function initAll() {
    initPreloader();
    initShutterTransitions();
    initViewfinderChrome();
    initTypographyAndReveals();
    initImageRevealsAndParallax();
    initStudioMarquee();
    initMetricCounters();
    initOpticalTilt();
    initMagnetics();
    initViewfinderCursor();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  window.addEventListener('load', () => {
    if (ScrollTrigger) ScrollTrigger.refresh();
  });

  window.PEY_MOTION = {
    lenis,
    dismissOverlays() {
      dismissPreloader(true);
      resetShutter();
    },
    refresh() {
      if (ScrollTrigger) ScrollTrigger.refresh();
    },
    pulseViewfinder,
    setChapterMeta
  };
})();
