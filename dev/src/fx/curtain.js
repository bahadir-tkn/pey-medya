// Sayfalar arası geçiş.
// Ayrılırken: üst kenarı kemer biçimli panel alttan yükselip ekranı kapatır, sonra yeni sayfa açılır.
// Gelişte: kemer açılışı tamamen CSS ile, ilk karede başlar. JS'yi ya da 3D'yi beklemez.
import gsap from 'gsap';
import { html, reduced, samePage } from './env.js';

const curtain = document.querySelector('[data-curtain]');
const sweep = curtain ? curtain.querySelector('.curtain-sweep') : null;

// CSS açılışı bitince sınıfı temizle
export function settleArrival() {
  if (!html.classList.contains('is-covered')) return;
  setTimeout(() => html.classList.remove('is-covered'), 1100);
}

function cover() {
  if (!sweep) return Promise.resolve();
  try { sessionStorage.setItem('pey-cover', '1'); } catch (e) { /* yok say */ }
  html.classList.add('is-leaving');
  curtain.classList.add('is-active');
  return gsap.fromTo(sweep, { yPercent: 66.67 }, { yPercent: -16.67, duration: 0.5, ease: 'power3.in' }).then();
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
      html.classList.remove('is-leaving', 'is-covered');
      curtain.classList.remove('is-active');
    }
  });
}
