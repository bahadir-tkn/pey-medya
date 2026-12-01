// Sayfanın 3D girişini kurar ve HTML metinlerini sahneye bağlar.
import { Stage, webglAvailable } from '../three/stage.js';
import { createStudio } from '../three/studio.js';
import { createOrbit, createPortal } from '../three/orbit.js';
import { gsap, ScrollTrigger, SplitText } from './motion.js';
import { html, reduced, isMobile } from './env.js';
import { navigateWithCurtain } from './curtain.js';

// 3D nesneleri metnin kaplamadığı alana yerleştirmek için serbest dikdörtgeni ölçer
function makeGetFree(section, stageEl) {
  return (W, H) => {
    const sr = stageEl.getBoundingClientRect();
    const copies = [...section.querySelectorAll('[data-hero-copy]')].filter((c) => c.offsetParent !== null);
    const ctas = [...section.querySelectorAll('[data-hero-cta]')].filter((c) => c.offsetParent !== null);
    const header = document.querySelector('[data-header]');
    const headerH = header ? header.offsetHeight : 64;
    if (W >= 960 && W / H > 1.1) {
      const rights = [...copies, ...ctas].map((c) => c.getBoundingClientRect().right - sr.left);
      const x = Math.min(W * 0.56, Math.max(W * 0.38, ...rights) + 40);
      return { x, y: headerH, w: W - x - 24, h: H - headerH - 28 };
    }
    const top = Math.max(headerH, ...copies.map((c) => c.getBoundingClientRect().bottom - sr.top)) + 6;
    const bottom = Math.min(H - 12, ...ctas.map((c) => c.getBoundingClientRect().top - sr.top)) - 6;
    return { x: 0, y: top, w: W, h: Math.max(150, bottom - top) };
  };
}

function fallback(section) {
  html.classList.remove('fx-pin');
  section.classList.add('is-static');
}

export function initHero(cursorApi) {
  const section = document.querySelector('[data-hero3d]');
  if (!section) return { ready: Promise.resolve(), start() {} };
  const kind = section.dataset.hero3d;
  const stageEl = section.querySelector('[data-stage]');
  const canvas = section.querySelector('[data-canvas]');

  if (!webglAvailable()) {
    fallback(section);
    return { ready: Promise.resolve(), start() {} };
  }

  let stage;
  let scene;
  try {
    stage = new Stage({
      canvas,
      host: stageEl,
      tier: isMobile ? 1 : 0,
      getFree: makeGetFree(section, stageEl),
    });
    const onHover = (item) => {
      section.classList.toggle('is-hovering', !!item);
      section.querySelectorAll('[data-orb-tag]').forEach((t) => {
        t.classList.toggle('is-hot', !!item && t.getAttribute('href') === item.href);
      });
      if (cursorApi) cursorApi.force(item ? 'Keşfet' : null);
    };
    if (kind === 'studio') scene = createStudio(stage, { onHover, onBeat: (b) => setBeat(b), onStep: (s) => setStep(s) });
    else if (kind === 'orbit') scene = createOrbit(stage, { onHover });
    else scene = createPortal(stage);
  } catch (err) {
    console.warn('3D başlatılamadı', err);
    fallback(section);
    return { ready: Promise.resolve(), start() {} };
  }

  section.classList.add('has-3d');
  window.__peyStage = stage; // test ve kayıt araçları için

  // Küreye tıklayınca ilgili hizmete git
  stageEl.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const item = scene.getHovered && scene.getHovered();
    if (!item) return;
    const href = item.href;
    if (href.startsWith('#')) {
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigateWithCurtain(href);
    }
  });

  // Etiketler
  if (kind === 'studio') {
    scene.bindLabels(
      [...section.querySelectorAll('[data-step-tag]')],
      [...section.querySelectorAll('[data-orb-tag]')],
    );
  } else {
    scene.bindLabels([...section.querySelectorAll('[data-orb-tag]')]);
  }

  // Metin yüksekliği değişince (yazı tipi, döndürme) kadrajı yenile
  const reframe = () => stage.applyFraming();
  const ro = new ResizeObserver(reframe);
  section.querySelectorAll('[data-hero-copy], [data-hero-cta]').forEach((el) => ro.observe(el));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reframe);

  /* --- Ana sayfa: kaydırmaya bağlı bölümler --- */
  const beats = [...section.querySelectorAll('[data-beat]')];
  const titleSplits = new Map();
  let currentBeat = 0;
  let beatTween = null;

  function splitTitle(beatEl) {
    if (titleSplits.has(beatEl)) return titleSplits.get(beatEl);
    const title = beatEl.querySelector('[data-beat-title]');
    const split = title ? SplitText.create(title, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' }) : null;
    titleSplits.set(beatEl, split);
    return split;
  }

  function animateBeatIn(beatEl, delay = 0) {
    const split = splitTitle(beatEl);
    const extras = beatEl.querySelectorAll('.kicker, .beat-lead, .beat-actions > *');
    if (beatTween) beatTween.kill();
    beatTween = gsap.timeline({ delay });
    if (split) beatTween.fromTo(split.words, { yPercent: 115 }, { yPercent: 0, duration: 1.0, ease: 'expo.out', stagger: 0.035 }, 0);
    beatTween.fromTo(extras, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.12);
    return beatTween;
  }

  function setBeat(b) {
    if (!beats.length) return;
    section.dataset.beat = String(b);
    beats.forEach((el, i) => el.classList.toggle('is-active', i === b));
    if (b !== currentBeat && !reduced) animateBeatIn(beats[b]);
    currentBeat = b;
    section.querySelectorAll('[data-rail]').forEach((d, i) => d.classList.toggle('is-on', i <= b));
  }

  function setStep(s) {
    section.dataset.step = String(s);
    section.querySelectorAll('[data-step-line]').forEach((l, i) => l.classList.toggle('is-on', s >= 0 && i <= s));
    section.querySelectorAll('[data-step-tag]').forEach((t, i) => t.classList.toggle('is-active', i === s));
  }

  if (kind === 'studio' && html.classList.contains('fx-pin')) {
    const fill = section.querySelector('[data-rail-fill]');
    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate(self) {
        scene.setProgress(self.progress);
        if (fill) fill.style.transform = `scaleY(${self.progress})`;
      },
    });
    // Ray noktaları ilgili bölüme götürür
    section.querySelectorAll('[data-rail]').forEach((dot, i) => {
      dot.addEventListener('click', () => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        const span = section.offsetHeight - window.innerHeight;
        const y = top + span * [0, 0.47, 0.88][i];
        if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.4 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      });
    });
  }

  // Gölgelendiricileri önceden derle, ilk kareyi çiz
  const ready = (async () => {
    try {
      const r = stage.renderer;
      if (r.extensions.has('KHR_parallel_shader_compile')) await r.compileAsync(stage.scene, stage.camera);
      else r.compile(stage.scene, stage.camera);
    } catch (e) { /* derleme hatası olursa normal çizimle devam */ }
    stage.renderOnce();
    section.classList.add('is-ready');
  })();

  return {
    ready,
    start({ skipIntro = false } = {}) {
      scene.playIntro(skipIntro || reduced);
      if (reduced) {
        stage.renderOnce();
        return;
      }
      stage.start();
      if (beats.length) animateBeatIn(beats[0], 0.25);
      else {
        const copy = section.querySelector('[data-hero-copy]');
        if (copy) {
          const title = copy.querySelector('h1');
          const split = title ? SplitText.create(title, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' }) : null;
          const tl = gsap.timeline({ delay: 0.2 });
          if (split) tl.from(split.words, { yPercent: 115, duration: 1, ease: 'expo.out', stagger: 0.04 }, 0);
          tl.from(section.querySelectorAll('.kicker, .lead, .channels > *, [data-hero-cta] > *'), {
            y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07,
          }, 0.15);
        }
      }
    },
  };
}
