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
    if (ScrollTrigger) ScrollTrigger.config({ ignoreMobileResize: true });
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

  if (!REDUCE && FINE && LenisCtor) {
    try {
      lenis = new LenisCtor({
        lerp: 0.085,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.35,
        smoothWheel: true,
        syncTouch: false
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

  let mobileScrollTween = null;
  function cancelMobileScrollTween() {
    if (mobileScrollTween) {
      mobileScrollTween.kill();
      mobileScrollTween = null;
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
    const destTop = Math.max(0, top);

    if (immediate || !gsap) {
      cancelMobileScrollTween();
      window.scrollTo({
        top: destTop,
        behavior: immediate ? 'auto' : 'smooth'
      });
      return;
    }

    cancelMobileScrollTween();
    const proxy = { y: window.scrollY || window.pageYOffset || 0 };
    const onInterrupt = () => {
      cancelMobileScrollTween();
      window.removeEventListener('touchstart', onInterrupt);
      window.removeEventListener('wheel', onInterrupt);
    };
    window.addEventListener('touchstart', onInterrupt, { passive: true, once: true });
    window.addEventListener('wheel', onInterrupt, { passive: true, once: true });
    mobileScrollTween = gsap.to(proxy, {
      y: destTop,
      duration: typeof o.duration === 'number' ? o.duration : 0.85,
      ease: 'power3.out',
      onUpdate: () => {
        window.scrollTo({ top: proxy.y, behavior: 'auto' });
      },
      onComplete: () => {
        mobileScrollTween = null;
        window.removeEventListener('touchstart', onInterrupt);
        window.removeEventListener('wheel', onInterrupt);
        if (ScrollTrigger) ScrollTrigger.update();
      }
    });
  };

  let scrollLocked = false;
  let activeFixedLock = false;
  let savedScrollY = 0;

  window.PEY_SCROLL_LOCK = function (locked) {
    const on = Boolean(locked);
    if (on === scrollLocked) return;
    scrollLocked = on;

    if (on) {
      activeFixedLock = !FINE || window.innerWidth <= 960;
      if (activeFixedLock) {
        savedScrollY = window.scrollY || window.pageYOffset || 0;
        document.documentElement.classList.add('is-scroll-locked');
        document.body.style.position = 'fixed';
        document.body.style.top = `${-savedScrollY}px`;
        document.body.style.left = '0';
        document.body.style.right = '0';
        document.body.style.width = '100%';
      } else {
        document.body.style.overflow = 'hidden';
      }
    } else {
      if (activeFixedLock) {
        activeFixedLock = false;
        document.documentElement.classList.remove('is-scroll-locked');
        document.documentElement.style.scrollBehavior = 'auto';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        window.scrollTo({ top: savedScrollY, behavior: 'auto' });
        void document.body.offsetHeight;
        document.documentElement.style.scrollBehavior = '';
      } else {
        document.body.style.overflow = '';
      }
    }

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
    preloaderTimer = setTimeout(() => dismissPreloader(false), FINE ? 680 : 540);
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
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isNavigating) {
        resetShutter();
      }
    });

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
     4. VİZÖR KÖŞE ÇERÇEVELERİ
     -------------------------------------------------------------------------- */
  function pulseViewfinder() {
    if (REDUCE || !gsap) return;
    const brackets = document.querySelectorAll('.vf-corners i');
    if (!brackets.length) return;
    gsap.fromTo(brackets,
      { scale: 1.24, borderColor: '#DFC79F' },
      { scale: 1, borderColor: 'rgba(223, 199, 159, 0.34)', duration: 0.55, ease: 'power3.out', clearProps: 'transform,borderColor' }
    );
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
      if (ey) ey.classList.add('is-drawn');
      if (lead) {
        gsap.from(lead, FINE ? {
          y: 18,
          opacity: 0,
          filter: 'blur(5px)',
          duration: 0.72,
          delay: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity,filter'
        } : {
          y: 16,
          opacity: 0,
          duration: 0.56,
          delay: 0.10,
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
      gsap.from(el, FINE ? {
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
      } : {
        y: 16,
        opacity: 0,
        duration: 0.54,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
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
      gsap.set(batchTargets, FINE
        ? { opacity: 0, y: 28, scale: 0.97, filter: 'blur(5px)' }
        : { opacity: 0, y: 22, scale: 0.98 }
      );
      ScrollTrigger.batch(batchTargets, {
        start: 'top 99%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, FINE ? {
            y: 0,
            opacity: 1,
            scale: 1,
            filter: 'blur(0px)',
            duration: 0.68,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter'
          } : {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.56,
            stagger: 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          });
        }
      });
    }

    const procLine = document.querySelector('.process-line-fill');
    if (procLine) {
      const procTrigger = procLine.closest('.process-timeline') || procLine;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 601px)', () => {
        gsap.fromTo(procLine,
          { scaleX: 0, scaleY: 1 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: procTrigger,
              start: 'top 92%',
              end: 'bottom 55%',
              scrub: true
            }
          }
        );
      });
      mm.add('(max-width: 600px)', () => {
        gsap.fromTo(procLine,
          { scaleX: 1, scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: procTrigger,
              start: 'top 88%',
              end: 'bottom 60%',
              scrub: true
            }
          }
        );
      });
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
          duration: FINE ? 0.95 : 0.72,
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
          scale: FINE ? 1.14 : 1.08,
          duration: FINE ? 1.05 : 0.78,
          ease: 'power3.out',
          clearProps: 'scale',
          scrollTrigger: {
            trigger: frame,
            start: 'top 90%',
            once: true
          }
        });

        if (FINE) {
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
      }
    });

    if (FINE) {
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
  }

  /* --------------------------------------------------------------------------
     7. TÜRKÇE METRİK SAYAÇLARI (.ref-reach, .impact-val)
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
      duration: FINE ? 0.52 : 0.44,
      ease: 'power3.inOut',
      stagger: 0.025,
      scale: true,
      absoluteOnLeave: true,
      onEnter: (els) => gsap.fromTo(els,
        FINE ? { opacity: 0, scale: 0.92, filter: 'blur(6px)' } : { opacity: 0, scale: 0.94 },
        FINE
          ? { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.42, ease: 'power3.out', clearProps: 'filter,transform,opacity' }
          : { opacity: 1, scale: 1, duration: 0.36, ease: 'power3.out', clearProps: 'transform,opacity' }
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
     11. ÖZEL VİZÖR İMLECİ (.vf-cursor & .vf-cursor-dot)
     -------------------------------------------------------------------------- */
  function initViewfinderCursor() {
    if (!FINE || REDUCE || !gsap) return;
    document.documentElement.classList.add('has-vf-cursor');

    const cursor = document.createElement('div');
    cursor.className = 'vf-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<div class="vf-cursor-ring"><i></i><i></i><i></i><i></i></div><span class="vf-cursor-label"></span>';

    const dot = document.createElement('div');
    dot.className = 'vf-cursor-dot';
    dot.setAttribute('aria-hidden', 'true');

    document.body.appendChild(cursor);
    document.body.appendChild(dot);

    const labelEl = cursor.querySelector('.vf-cursor-label');
    gsap.set([cursor, dot], { xPercent: -50, yPercent: -50, x: -120, y: -120 });

    const qX = gsap.quickTo(cursor, 'x', { duration: 0.11, ease: 'power3.out' });
    const qY = gsap.quickTo(cursor, 'y', { duration: 0.11, ease: 'power3.out' });
    let lastX = -1;
    let lastY = -1;

    function setState(mode, labelText) {
      const hidden = mode === 'hidden';
      const lock = mode === 'lock';
      cursor.classList.toggle('is-hidden', hidden);
      dot.classList.toggle('is-hidden', hidden);
      cursor.classList.toggle('is-lock', lock);
      dot.classList.toggle('is-lock', lock);
      cursor.classList.toggle('is-label', Boolean(labelText));
      if (labelEl) labelEl.textContent = labelText || '';
    }

    function setActive(active) {
      cursor.classList.toggle('is-active', active);
      dot.classList.toggle('is-active', active);
    }

    function setDown(down) {
      cursor.classList.toggle('is-down', down);
      dot.classList.toggle('is-down', down);
    }

    function updateTarget(t) {
      if (!t || !t.closest) {
        cursor.classList.remove('is-on-dark');
        dot.classList.remove('is-on-dark');
        setState('', '');
        return;
      }

      const onLightInsideDark = Boolean(t.closest(
        '.nav .btn--dark, .scrolly-sticky .btn--dark, .section--cinema .btn--dark, .hud-dot.is-active'
      ));
      const onDark = !onLightInsideDark && Boolean(t.closest(
        '.nav, .scrolly-sticky, .section--cinema, .subpage-hero, .footer, .lb, .impact-strip, .btn--dark, .btn--cobalt, .filter-pill.is-active, .chip[aria-pressed="true"], .subnav-inner a.is-active, .ref-badge'
      ));
      cursor.classList.toggle('is-on-dark', onDark);
      dot.classList.toggle('is-on-dark', onDark);

      if (t.closest('input, textarea, select, [contenteditable="true"]')) {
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
      } else if (t.closest('a[href], button, [role="button"], .btn, .nav-link, .chip, .filter-pill, .hud-dot, .hud-pill, .hud-nav-btn, .circle-arrow, .channel-card, .faq-q, .subnav-inner a, .discipline-card, .lb-btn')) {
        setState('lock', '');
      } else {
        setState('', '');
      }
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') {
        document.documentElement.classList.remove('has-vf-cursor');
        setActive(false);
        setDown(false);
        return;
      }

      lastX = e.clientX;
      lastY = e.clientY;
      document.documentElement.classList.add('has-vf-cursor');
      setActive(true);
      gsap.set(dot, { x: lastX, y: lastY });
      qX(lastX);
      qY(lastY);
      updateTarget(e.target);
    }, { passive: true });

    window.addEventListener('scroll', () => {
      if (!cursor.classList.contains('is-active') || lastX < 0 || lastY < 0) return;
      updateTarget(document.elementFromPoint(lastX, lastY));
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        document.documentElement.classList.remove('has-vf-cursor');
        setActive(false);
        return;
      }
      setDown(true);
    }, { passive: true });

    window.addEventListener('pointerup', () => setDown(false), { passive: true });
    window.addEventListener('pointercancel', () => setDown(false), { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      setActive(false);
      setDown(false);
    });
    window.addEventListener('blur', () => {
      setActive(false);
      setDown(false);
    });
  }

  /* --------------------------------------------------------------------------
     BAŞLATMA & GENEL API
     -------------------------------------------------------------------------- */
  function initAll() {
    initPreloader();
    initShutterTransitions();
    initTypographyAndReveals();
    initImageRevealsAndParallax();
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
    pulseViewfinder
  };
})();
