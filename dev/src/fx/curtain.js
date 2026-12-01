// Açılış perdesi ve sayfalar arası geçiş.
// Gelişte: lacivert örtüde alttan bir kemer açılır ve büyüyerek sayfayı gösterir.
// Ayrılırken: üst kenarı kemer biçimli panel alttan yükselip ekranı kapatır.
import gsap from 'gsap';
import { html, reduced, samePage, wait } from './env.js';

const curtain = document.querySelector('[data-curtain]');
const veil = curtain ? curtain.querySelector('.curtain-veil') : null;
const sweep = curtain ? curtain.querySelector('.curtain-sweep') : null;
const brand = curtain ? curtain.querySelector('.curtain-brand') : null;
const counter = curtain ? curtain.querySelector('[data-count]') : null;

function finish() {
  html.classList.remove('has-preloader', 'is-covered', 'is-leaving');
  if (curtain) curtain.classList.remove('is-active');
  try { sessionStorage.removeItem('pey-cover'); } catch (e) { /* yok say */ }
}

export function curtainMode() {
  if (html.classList.contains('has-preloader')) return 'preloader';
  if (html.classList.contains('is-covered')) return 'cover';
  return null;
}

// Perdeyi açar. ready: sahne hazır olunca çözülen söz; en fazla maxWait ms beklenir.
// Dönen söz, içerik animasyonlarının başlayabileceği anda çözülür.
export async function openCurtain(ready, { minTime = 0, maxWait = 2600 } = {}) {
  const mode = curtainMode();
  if (!mode || !veil) { finish(); return; }
  html.classList.add('curtain-js');
  gsap.set(veil, { '--r': '0vh' });
  const started = performance.now();

  if (mode === 'preloader' && counter) {
    const state = { n: 0 };
    const draw = (v) => { counter.textContent = String(Math.round(v)); };
    const tick = gsap.to(state, { n: 86, duration: 1.7, ease: 'power2.out', onUpdate: () => draw(state.n) });
    await Promise.race([ready, wait(maxWait)]);
    const left = minTime - (performance.now() - started);
    if (left > 0) await wait(left);
    tick.kill();
    await gsap.to(state, { n: 100, duration: 0.3, ease: 'power1.out', onUpdate: () => draw(state.n) });
    try { sessionStorage.setItem('pey-seen', '1'); } catch (e) { /* yok say */ }
  } else {
    await Promise.race([ready, wait(maxWait)]);
  }

  const tl = gsap.timeline({ onComplete: finish });
  if (brand) tl.to(brand, { opacity: 0, y: -28, scale: 0.96, duration: 0.5, ease: 'power2.in' }, 0);
  tl.to(veil, { '--r': '185vh', duration: 1.35, ease: 'expo.inOut' }, mode === 'preloader' ? 0.2 : 0);
  return new Promise((resolve) => {
    tl.call(resolve, null, mode === 'preloader' ? 0.75 : 0.45);
  });
}

function cover() {
  if (!sweep) return Promise.resolve();
  try { sessionStorage.setItem('pey-cover', '1'); } catch (e) { /* yok say */ }
  html.classList.add('is-leaving', 'curtain-js');
  curtain.classList.add('is-active');
  return gsap.fromTo(sweep, { yPercent: 66.67 }, { yPercent: -16.67, duration: 0.72, ease: 'power3.inOut' }).then();
}

export function navigateWithCurtain(href) {
  if (reduced) { location.href = href; return; }
  cover().then(() => { location.href = href; });
}

export function bindPageTransitions() {
  if (reduced || !sweep) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || /^(mailto|tel|javascript):/i.test(href)) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (samePage(url)) return;
    e.preventDefault();
    navigateWithCurtain(url.href);
  });

  // Geri tuşuyla önbellekten dönülürse perde açık kalmasın
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      gsap.set(sweep, { yPercent: 66.67 });
      finish();
    }
  });
}
