/* ============================================================================
   Pey Medya — Alt Sayfalar Fotogerçekçi 3D Kamera (monolith-3d.js)
   Ana sayfadaki yüksek detaylı gerçek 3D kamera modelini + PBR dokuları kullanır.
   ============================================================================ */
(() => {
  'use strict';

  const T = window.PEY_THREE;
  if (!T || typeof window.PEY_BUILD_CAMERA_RIG !== 'function') return;

  const REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function initSubpageCamera() {
    const wrap = document.getElementById('subpageHero3d');
    const canvas = document.getElementById('subpage3dCanvas');
    const flashVeil = document.getElementById('subpageFlashVeil');
    if (!wrap || !canvas) return;

    let renderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    if (T.ACESFilmicToneMapping) renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new T.Scene();

    if (T.PMREMGenerator && T.RoomEnvironment) {
      try {
        const pmrem = new T.PMREMGenerator(renderer);
        const env = new T.RoomEnvironment();
        const rt = pmrem.fromScene(env, 0.04);
        scene.environment = rt.texture;
        env.dispose && env.dispose();
        pmrem.dispose && pmrem.dispose();
      } catch (_) {}
    }

    const cam = new T.PerspectiveCamera(32, 1, 0.1, 40);
    cam.position.set(0, 0, 8.2);

    scene.add(new T.AmbientLight('#fffcf7', 1.75));
    scene.add(new T.HemisphereLight('#ffffff', '#ddd8cd', 1.35));
    const key = new T.DirectionalLight('#fffdf8', 2.9);
    key.position.set(4.8, 5.8, 5.6);
    scene.add(key);
    const fill = new T.DirectionalLight('#eef2ff', 1.3);
    fill.position.set(-4.5, 2.0, 4.0);
    scene.add(fill);
    const rim = new T.DirectionalLight('#4868ff', 1.75);
    rim.position.set(-5.0, 2.4, -2.6);
    scene.add(rim);

    const flashBurst = new T.PointLight('#fff6d8', 0, 18, 2.0);
    scene.add(flashBurst);

    let renderFrame = () => {};
    const rig = window.PEY_BUILD_CAMERA_RIG(T, renderer, () => {
      window.__PEY_CAMERA_READY = true;
      window.dispatchEvent(new CustomEvent('pey:camera-ready'));
      renderFrame(performance.now(), true);
    });
    if (!rig) return;
    const camRoot = rig.cameraRoot;
    const recoilGroup = rig.cameraImpulseGroup;
    scene.add(camRoot);

    let w = 1440, h = 420, isMobile = false;
    function resize() {
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      if (!w || !h) return;
      isMobile = w < 880;
      renderer.setSize(w, h, false);
      cam.fov = isMobile ? 40 : 32;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      if (REDUCE) renderFrame(performance.now(), true);
    }
    window.addEventListener('resize', resize, { passive: true });

    let mouseX = 0, mouseY = 0;
    let smoothMX = 0, smoothMY = 0;
    let flashTime = -999;
    let recoilZ = 0, recoilRX = 0;
    let explodeT = 0;

    wrap.addEventListener('pointermove', (e) => {
      if (REDUCE || e.pointerType === 'touch') return;
      const r = wrap.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseY = -(((e.clientY - r.top) / r.height) * 2 - 1);
    }, { passive: true });

    wrap.addEventListener('pointerleave', () => {
      mouseX = 0; mouseY = 0;
    }, { passive: true });

    function triggerFlash() {
      flashTime = performance.now();
      recoilZ = -0.15;
      recoilRX = -0.05;
      if (flashVeil && !REDUCE) {
        flashVeil.classList.remove('is-flashing');
        void flashVeil.offsetWidth;
        flashVeil.classList.add('is-flashing');
      }
      if (window.PEY_MOTION && window.PEY_MOTION.pulseViewfinder) {
        window.PEY_MOTION.pulseViewfinder();
      }
    }

    const raycaster = new T.Raycaster();
    const ndc = new T.Vector2();
    canvas.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('a, button')) return;
      const r = canvas.getBoundingClientRect();
      ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      raycaster.setFromCamera(ndc, cam);
      if (raycaster.intersectObject(camRoot, true).length > 0) {
        triggerFlash();
        if (REDUCE) renderFrame(performance.now(), true);
      }
    });

    const cornerVec = new T.Vector3();
    function getCameraScreenBounds() {
      camRoot.updateMatrixWorld(true);
      const xs = [-1.76, 1.28];
      const ys = [-0.92, 1.50];
      const zs = [-0.90, 2.08 + explodeT * 2.66];
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (let ix = 0; ix < 2; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          for (let iz = 0; iz < 2; iz++) {
            cornerVec.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(camRoot.matrixWorld).project(cam);
            const sx = (cornerVec.x * 0.5 + 0.5) * w;
            const sy = (-cornerVec.y * 0.5 + 0.5) * h;
            if (sx < minX) minX = sx;
            if (sx > maxX) maxX = sx;
            if (sy < minY) minY = sy;
            if (sy > maxY) maxY = sy;
          }
        }
      }
      return { left: minX, right: maxX, top: minY, bottom: maxY };
    }

    let inView = true;
    let rafId = 0;
    let lastNow = performance.now();

    function applyPose(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const damp = REDUCE ? 1 : 1 - Math.exp(-5.0 * dt);
      const dampRec = REDUCE ? 1 : 1 - Math.exp(-8.5 * dt);

      if (REDUCE) {
        smoothMX = 0;
        smoothMY = 0;
        recoilZ = 0;
        recoilRX = 0;
      } else {
        smoothMX += (mouseX - smoothMX) * damp;
        smoothMY += (mouseY - smoothMY) * damp;
        recoilZ += (0 - recoilZ) * dampRec;
        recoilRX += (0 - recoilRX) * dampRec;
      }
      recoilGroup.position.z = recoilZ;
      recoilGroup.rotation.x = recoilRX;

      const wrapRect = wrap.getBoundingClientRect();
      const heroP = REDUCE ? 0 : clamp01(-wrapRect.top / Math.max(1, wrap.offsetHeight));

      if (!REDUCE) {
        explodeT = heroP * 0.28;
        rig.setExplode(explodeT, now * 0.001);
        rig.setDialSpin(heroP * 1.6);
      } else {
        explodeT = 0;
        rig.setExplode(0, 0);
        rig.setDialSpin(0);
      }

      let posX, posY, scaleVal;
      if (isMobile) {
        const camZ = 0.1;
        const visH = 2 * Math.tan((cam.fov * Math.PI / 180) / 2) * (cam.position.z - camZ);
        const targetScreenY = 72 + 102;
        const ndcY = 1 - (targetScreenY / Math.max(1, h)) * 2;
        posX = 0;
        posY = ndcY * (visH / 2);
        scaleVal = Math.min(0.40, (175 / Math.max(420, h)) * (visH / 2.42));
      } else {
        const scrollDrift = Math.min(heroP * 0.32, 0.30);
        posX = (w > 1200 ? 1.95 : 1.58) + smoothMX * 0.14;
        posY = -0.16 - smoothMY * 0.10 - scrollDrift;
        scaleVal = 0.66;
      }

      camRoot.position.set(posX, posY, 0.1);
      camRoot.scale.setScalar(scaleVal);
      camRoot.rotation.set(
        0.08 - smoothMY * 0.12 + heroP * 0.10,
        -0.44 + smoothMX * 0.18 + heroP * 0.28,
        0
      );

      const since = (now - flashTime) / 1000;
      const fEnv = !REDUCE && since >= 0 && since < 0.9 ? Math.pow(Math.max(0, 1 - since / 0.85), 2.8) : 0;
      rig.setFlashVisual(fEnv, now * 0.001);
      flashBurst.position.set(camRoot.position.x, camRoot.position.y + 1.5, camRoot.position.z + 1.2);
      flashBurst.intensity = fEnv * 28.0;
    }

    renderFrame = function (now, manualStep) {
      if (!manualStep && (REDUCE || !inView || document.hidden)) {
        rafId = 0;
        return;
      }
      applyPose(now);
      renderer.render(scene, cam);
      if (!manualStep && !REDUCE) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    function start() {
      if (REDUCE) {
        renderFrame(performance.now(), true);
        return;
      }
      if (!rafId && inView && !document.hidden) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
      }, { threshold: 0.01 }).observe(wrap);
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) start();
    });

    resize();
    start();

    window.__PEY_SUBPAGE_DEBUG = () => {
      applyPose(performance.now());
      renderer.render(scene, cam);
      return {
        cameraBounds: getCameraScreenBounds(),
        viewport: { w, h, isMobile }
      };
    };

    window.__PEY_SUBPAGE_SNAPSHOT = () => {
      applyPose(performance.now());
      renderer.render(scene, cam);
      const out = document.createElement('canvas');
      out.width = wrap.clientWidth || 1440;
      out.height = wrap.clientHeight || 420;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#F6F4EF';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(canvas, 0, 0, out.width, out.height);
      const head = wrap.querySelector('.subpage-hero-copy, .container');
      if (head) {
        const r = head.getBoundingClientRect();
        ctx.fillStyle = '#0B1228';
        ctx.font = '800 32px sans-serif';
        ctx.fillText((head.innerText || '').trim().split('\n')[0] || 'Subpage', Math.max(40, r.left), Math.max(80, r.top + 40));
      }
      return out.toDataURL('image/png');
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSubpageCamera);
  } else {
    initSubpageCamera();
  }
})();
