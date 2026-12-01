// Pey Medya efekt paketi giriş noktası.
// Temel işlevler (menü, planlayıcı, alt çubuk) assets/js/main.js'te; bu paket görsel katmandır.
// Bir hata olursa site yine çalışır, sadece efektler devreye girmez.
import { html, reduced } from './fx/env.js';
import { curtainMode, openCurtain, bindPageTransitions } from './fx/curtain.js';
import {
  ScrollTrigger, initSmooth, initReveals, initInView, initMarquee, initHighlight,
  initProcess, initGallery, initWave, initMagnetic, initCursor,
} from './fx/motion.js';
import { initHero } from './fx/hero.js';

function safe(fn, name) {
  try { return fn(); } catch (e) { console.warn('[fx] ' + name, e); return null; }
}

async function boot() {
  html.classList.add('fx-ready');
  safe(initSmooth, 'smooth');
  const cursor = safe(initCursor, 'cursor');
  const hero = safe(() => initHero(cursor), 'hero') || { ready: Promise.resolve(), start() {} };

  safe(bindPageTransitions, 'transitions');
  safe(initMarquee, 'marquee');
  safe(initHighlight, 'highlight');
  safe(initProcess, 'process');
  safe(initGallery, 'gallery');
  safe(initWave, 'wave');
  safe(initMagnetic, 'magnetic');
  safe(initInView, 'inview');

  const mode = curtainMode();
  await openCurtain(hero.ready, { minTime: mode === 'preloader' ? 1300 : 0 });
  hero.start();
  // Başlık açılışları perde kalktıktan sonra tetiklensin
  safe(initReveals, 'reveals');
  ScrollTrigger.refresh();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

export { reduced };
