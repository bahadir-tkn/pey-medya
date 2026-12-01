export const html = document.documentElement;
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const isMobile = window.matchMedia('(max-width: 899px), (pointer: coarse)').matches;

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Aynı sayfa mı? /, /index.html ve /hizmetler, /hizmetler.html eşdeğer sayılır
export function samePage(url) {
  const norm = (p) => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  return url.origin === location.origin && norm(url.pathname) === norm(location.pathname) && url.search === location.search;
}
