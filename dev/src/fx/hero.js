// Sayfanın 3D girişini kurar ve HTML etiketlerini sahneye bağlar.
// Bu modül ayrı bir parça olarak, sayfa açıldıktan sonra yüklenir; ilk görüntüyü bekletmez.
import { Stage, webglAvailable } from '../three/stage.js';
import { createStudio } from '../three/studio.js';
import { createOrbit, createPortal } from '../three/orbit.js';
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
  section.classList.add('is-static');
  // Basamak çizimi görünür olunca main.js onu canlandırır
}

export function initHero(cursorApi) {
  const section = document.querySelector('[data-hero3d]');
  if (!section) return;
  const kind = section.dataset.hero3d;
  const stageEl = section.querySelector('[data-stage]');
  const canvas = section.querySelector('[data-canvas]');

  if (!webglAvailable()) {
    fallback(section);
    return;
  }

  let stage;
  let scene;
  const onHover = (item) => {
    section.classList.toggle('is-hovering', !!item);
    section.querySelectorAll('[data-orb-tag]').forEach((t) => {
      t.classList.toggle('is-hot', !!item && t.getAttribute('href') === item.href);
    });
    if (cursorApi) cursorApi.force(item ? 'Keşfet' : null);
  };
  const onStep = (s) => {
    section.querySelectorAll('[data-step-tag]').forEach((t, i) => {
      t.classList.toggle('is-active', i === s);
      t.classList.toggle('is-done', s >= 0 && i < s);
    });
    stage.invalidateLabels();
  };

  try {
    stage = new Stage({
      canvas,
      host: stageEl,
      tier: isMobile ? 1 : 0,
      getFree: makeGetFree(section, stageEl),
    });
    if (kind === 'studio') scene = createStudio(stage, { onHover, onStep });
    else if (kind === 'orbit') scene = createOrbit(stage, { onHover });
    else scene = createPortal(stage);
  } catch (err) {
    console.warn('3D başlatılamadı', err);
    fallback(section);
    return;
  }

  section.classList.add('has-3d');
  window.__peyStage = stage; // test ve kayıt araçları için

  // Küreye tıklayınca ilgili hizmete git (masaüstü)
  stageEl.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const item = scene.getHovered && scene.getHovered();
    if (!item) return;
    if (item.href.startsWith('#')) {
      const target = document.querySelector(item.href);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigateWithCurtain(item.href);
    }
  });

  if (kind === 'studio') scene.bindLabels([...section.querySelectorAll('[data-step-tag]')]);
  else scene.bindLabels([...section.querySelectorAll('[data-orb-tag]')]);

  // Metin yüksekliği değişince (yazı tipi, döndürme) kadrajı yenile
  const reframe = () => stage.applyFraming();
  const ro = new ResizeObserver(reframe);
  section.querySelectorAll('[data-hero-copy], [data-hero-cta]').forEach((el) => ro.observe(el));

  // Gölgelendiricileri derle, ilk kareyi çiz, sonra görünür yap ve canlandır
  (async () => {
    try {
      const r = stage.renderer;
      if (r.extensions.has('KHR_parallel_shader_compile')) await r.compileAsync(stage.scene, stage.camera);
      else r.compile(stage.scene, stage.camera);
    } catch (e) { /* derleme hatası olursa normal çizimle devam */ }
    scene.playIntro(reduced);
    stage.renderOnce();
    section.classList.add('is-ready');
    if (!reduced) stage.start();
  })();

  html.classList.add('has-3d-hero');
}
