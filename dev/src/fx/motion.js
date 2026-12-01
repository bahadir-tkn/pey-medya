// Kaydırma ve etkileşim efektleri: yumuşak kaydırma, başlık açılışları, kayan bant,
// kaydırdıkça aydınlanan yazı, süreç basamakları, hizmet galerisi, mıknatıs butonlar, imleç.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { html, reduced, finePointer } from './env.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText };

/* ---------- Yumuşak kaydırma (yalnızca masaüstü fare) ---------- */
export function initSmooth() {
  if (reduced || !finePointer) return null;
  const header = document.querySelector('[data-header]');
  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.1,
    anchors: { offset: -((header ? header.offsetHeight : 80) + 12) },
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
  return lenis;
}

/* ---------- Başlıklar satır satır, bloklar aşağıdan ---------- */
export function initReveals() {
  if (reduced) return;
  document.querySelectorAll('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines,words',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 108,
          duration: 1.05,
          ease: 'expo.out',
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        });
      },
    });
  });

  gsap.utils.toArray('[data-rise]').forEach((el) => {
    gsap.from(el, {
      y: 42,
      opacity: 0,
      duration: 1,
      ease: 'power3.out',
      delay: Number(el.dataset.rise) || 0,
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  gsap.utils.toArray('[data-stagger]').forEach((group) => {
    gsap.from(group.children, {
      y: 36,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      stagger: 0.08,
      scrollTrigger: { trigger: group, start: 'top 88%', once: true },
    });
  });

  // Kemer biçiminde açılış (çizimler)
  gsap.utils.toArray('[data-arch]').forEach((el) => {
    gsap.fromTo(el,
      { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 0px 0px)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 999px 999px 0px 0px)',
        duration: 1.4,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
  });
}

/* ---------- Görünür olunca SVG çizim animasyonları ---------- */
export function initInView() {
  const items = document.querySelectorAll('[data-anim]');
  if (!items.length) return;
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });
  items.forEach((el) => io.observe(el));
}

/* ---------- Kayan bant: kaydırma hızına göre hızlanır ---------- */
export function initMarquee() {
  document.querySelectorAll('[data-marquee]').forEach((row) => {
    const track = row.querySelector('.marquee-track');
    if (!track) return;
    const dir = Number(row.dataset.marquee) || 1;
    if (reduced) return;
    const tween = gsap.fromTo(track,
      { xPercent: dir > 0 ? 0 : -50 },
      { xPercent: dir > 0 ? -50 : 0, duration: 36, ease: 'none', repeat: -1 });
    const boost = { v: 1 };
    ScrollTrigger.create({
      trigger: row,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate(self) {
        const v = Math.min(Math.abs(self.getVelocity()) / 300, 5);
        gsap.to(boost, {
          v: 1 + v,
          duration: 0.2,
          overwrite: true,
          onUpdate: () => tween.timeScale(boost.v),
          onComplete: () => gsap.to(boost, { v: 1, duration: 1.2, ease: 'power2.out', onUpdate: () => tween.timeScale(boost.v) }),
        });
      },
    });
  });
}

/* ---------- Kaydırdıkça aydınlanan paragraf ---------- */
export function initHighlight() {
  document.querySelectorAll('[data-highlight]').forEach((el) => {
    if (reduced) return;
    const split = SplitText.create(el, { type: 'words', wordsClass: 'hl-word' });
    gsap.fromTo(split.words, { opacity: 0.16 }, {
      opacity: 1,
      ease: 'none',
      stagger: 0.12,
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 52%', scrub: true },
    });
  });
}

/* ---------- Süreç: basamaklar sırayla yükselir, çizgi dolar ---------- */
export function initProcess() {
  const process = document.querySelector('[data-process]');
  if (!process || reduced) return;
  const steps = process.querySelectorAll('.process-step');
  const line = document.querySelector('[data-process-line]');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 960px)', () => {
    gsap.from(steps, {
      yPercent: 55,
      opacity: 0,
      ease: 'power2.out',
      stagger: 0.18,
      scrollTrigger: { trigger: process, start: 'top 88%', end: 'top 38%', scrub: 0.8 },
    });
  });
  mm.add('(max-width: 959px)', () => {
    if (line) {
      gsap.fromTo(line, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: process, start: 'top 75%', end: 'bottom 60%', scrub: true },
      });
    }
    steps.forEach((s) => {
      gsap.from(s.querySelector('.process-no'), {
        scale: 0.3, opacity: 0, duration: 0.6, ease: 'back.out(2)',
        scrollTrigger: { trigger: s, start: 'top 80%', once: true },
      });
    });
  });
}

/* ---------- Hizmet galerisi: masaüstünde yatay kayar, telefonda parmakla ---------- */
export function initGallery() {
  const pin = document.querySelector('[data-gallery]');
  const track = document.querySelector('[data-gallery-track]');
  const bar = document.querySelector('[data-gallery-bar]');
  if (!pin || !track) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: () => '+=' + distance(),
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => { if (bar) bar.style.transform = `scaleX(${self.progress})`; },
      },
    });
  });
  // Telefonda yatay kaydırma ilerleme çubuğu
  mm.add('(max-width: 1023px)', () => {
    const onScroll = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? track.scrollLeft / max : 0})`;
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => track.removeEventListener('scroll', onScroll);
  });
}

/* ---------- Alt bilgi başlığı: harf harf ---------- */
export function initWave() {
  document.querySelectorAll('[data-wave]').forEach((el) => {
    const split = SplitText.create(el, { type: 'lines,words,chars', mask: 'lines', charsClass: 'wave-char' });
    split.chars.forEach((c, i) => c.style.setProperty('--i', i));
    if (reduced) return;
    gsap.from(split.chars, {
      yPercent: 120,
      opacity: 0,
      rotate: 8,
      duration: 0.9,
      ease: 'expo.out',
      stagger: 0.025,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
}

/* ---------- Mıknatıs butonlar (masaüstü) ---------- */
export function initMagnetic() {
  if (reduced || !finePointer) return;
  document.querySelectorAll('[data-magnetic], .btn').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)' });
    });
  });
}

/* ---------- Özel imleç (masaüstü) ---------- */
export function initCursor() {
  if (reduced || !finePointer) return null;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="cursor-ring"><span class="cursor-label"></span></div><div class="cursor-dot"></div>';
  document.body.appendChild(el);
  const ring = el.querySelector('.cursor-ring');
  const dot = el.querySelector('.cursor-dot');
  const label = el.querySelector('.cursor-label');
  const rx = gsap.quickTo(ring, 'x', { duration: 0.42, ease: 'power3.out' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.42, ease: 'power3.out' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power2.out' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power2.out' });
  html.classList.add('has-cursor');
  let forced = null;

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    el.classList.add('is-on');
    rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
  }, { passive: true });
  document.addEventListener('pointerleave', () => el.classList.remove('is-on'));
  document.addEventListener('pointerdown', () => el.classList.add('is-down'));
  document.addEventListener('pointerup', () => el.classList.remove('is-down'));

  const setState = (text, hover) => {
    label.textContent = text || '';
    el.classList.toggle('has-label', !!text);
    el.classList.toggle('is-hover', !!hover);
  };
  document.addEventListener('pointerover', (e) => {
    if (forced) return;
    const t = e.target.closest('a, button, summary, label, input, textarea, [data-cursor]');
    if (!t) { setState('', false); return; }
    if (t.matches('input, textarea')) { el.classList.add('is-text'); setState('', false); return; }
    el.classList.remove('is-text');
    setState(t.getAttribute('data-cursor') || '', true);
  });

  return {
    force(text) {
      forced = text || null;
      setState(text || '', !!text);
    },
  };
}
