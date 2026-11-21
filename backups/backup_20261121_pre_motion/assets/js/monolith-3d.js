/* ============================================================================
   Pey Medya — Alt Sayfalar Fotogerçekçi 3D Kamera (monolith-3d.js)
   Ana sayfadaki yüksek detaylı gerçek 3D kamera modelini + PBR dokuları kullanır.
   ============================================================================ */
(() => {
  'use strict';

  const T = window.PEY_THREE;
  if (!T || typeof window.PEY_BUILD_CAMERA_RIG !== 'function') return;

  function initSubpageCamera() {
    const wrap = document.getElementById('subpageHero3d');
    const canvas = document.getElementById('subpage3dCanvas');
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

    const rig = window.PEY_BUILD_CAMERA_RIG(T, renderer);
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
    }
    window.addEventListener('resize', resize, { passive: true });
    resize();

    let mouseX = 0, mouseY = 0;
    let smoothMX = 0, smoothMY = 0;
    let flashTime = -999;
    let recoilZ = 0, recoilRX = 0;

    wrap.addEventListener('pointermove', (e) => {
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
    }
    wrap.addEventListener('click', triggerFlash);

    let lastNow = performance.now();
    function render(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const damp = 1 - Math.exp(-5.0 * dt);
      const dampRec = 1 - Math.exp(-8.5 * dt);

      smoothMX += (mouseX - smoothMX) * damp;
      smoothMY += (mouseY - smoothMY) * damp;

      const scrollOffset = window.scrollY || 0;
      const scrollDrift = Math.min(scrollOffset * 0.0007, 0.30);

      recoilZ += (0 - recoilZ) * dampRec;
      recoilRX += (0 - recoilRX) * dampRec;
      recoilGroup.position.z = recoilZ;
      recoilGroup.rotation.x = recoilRX;

      const posX = isMobile ? 0.0 : (w > 1200 ? 1.95 : 1.58);
      const posY = isMobile ? 0.72 : -0.16;
      const scaleVal = isMobile ? 0.42 : 0.66;

      camRoot.position.set(posX + smoothMX * 0.14, posY - smoothMY * 0.10 - scrollDrift, 0.1);
      camRoot.scale.setScalar(scaleVal);
      camRoot.rotation.set(0.08 - smoothMY * 0.12, -0.44 + smoothMX * 0.18, 0);

      const since = (now - flashTime) / 1000;
      const fEnv = since >= 0 && since < 0.9 ? Math.pow(Math.max(0, 1 - since / 0.85), 2.8) : 0;
      rig.setFlashVisual(fEnv, now * 0.001);
      flashBurst.position.set(camRoot.position.x, camRoot.position.y + 1.5, camRoot.position.z + 1.2);
      flashBurst.intensity = fEnv * 28.0;

      renderer.render(scene, cam);
      requestAnimationFrame(render);
    }
    window.__PEY_SUBPAGE_SNAPSHOT = () => {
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
    requestAnimationFrame(render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSubpageCamera);
  } else {
    initSubpageCamera();
  }
})();
