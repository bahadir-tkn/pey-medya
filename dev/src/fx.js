// Pey Medya efekt paketi giriş noktası.
// Temel işlevler (menü, planlayıcı, alt çubuk) assets/js/main.js'te; bu paket görsel katmandır.
// Sayfa hiçbir şeyi beklemeden görünür. 3D sahne ayrı bir parça olarak, sayfa yüklendikten
// sonra boşta kalınan ilk anda yüklenir. Bir hata olursa site yine çalışır.
import { html } from './fx/env.js';
import { settleArrival, bindPageTransitions } from './fx/curtain.js';
import {
  ScrollTrigger, initSmooth, initReveals, initInView, initMarquee, initHighlight,
  initProcess, initGallery, initWave, initMagnetic, initCursor,
} from './fx/motion.js';

function safe(fn, name) {
  try { return fn(); } catch (e) { console.warn('[fx] ' + name, e); return null; }
}

function whenIdle(fn) {
  const run = () => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
}

function boot() {
  html.classList.add('fx-ready');
  // Telefonda adres çubuğu açılıp kapanınca konumlar yeniden hesaplanmasın (titreme yapar)
  ScrollTrigger.config({ ignoreMobileResize: true });
  settleArrival();
  safe(initSmooth, 'smooth');
  const cursor = safe(initCursor, 'cursor');
  safe(bindPageTransitions, 'transitions');
  safe(initMarquee, 'marquee');
  safe(initHighlight, 'highlight');
  safe(initProcess, 'process');
  safe(initGallery, 'gallery');
  safe(initWave, 'wave');
  safe(initMagnetic, 'magnetic');
  safe(initInView, 'inview');
  safe(initReveals, 'reveals');
  ScrollTrigger.refresh();

  if (document.querySelector('[data-hero3d]')) {
    whenIdle(() => {
      import('./fx/hero.js')
        .then((m) => m.initHero(cursor))
        .catch((e) => console.warn('[fx] 3D', e));
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
