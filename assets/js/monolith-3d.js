/* ============================================================================
   Pey Medya — Alt Sayfalar Canlı Sinema Stüdyosu Kamerası (monolith-3d.js)
   - Obsidian aydınlatma + lens eksenine bağlı volumetrik ışık konisi & toz partikülleri
   - Kamera metne/başlığa dönük durur; tıklanınca deklanşör flaşı & ışın darbesi verir
   ============================================================================ */
(() => {
  'use strict';

  const T = window.PEY_THREE;
  if (!T || typeof window.PEY_BUILD_CAMERA_RIG !== 'function') return;

  const REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function createBeamConeTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, 'rgba(255, 255, 255, 0.00)');
    g.addColorStop(0.06, 'rgba(255, 255, 255, 0.86)');
    g.addColorStop(0.20, 'rgba(255, 255, 255, 0.94)');
    g.addColorStop(0.46, 'rgba(255, 255, 255, 0.42)');
    g.addColorStop(0.74, 'rgba(255, 255, 255, 0.10)');
    g.addColorStop(0.92, 'rgba(255, 255, 255, 0.00)');
    g.addColorStop(1.00, 'rgba(255, 255, 255, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 512);
    return new T.CanvasTexture(c);
  }

  function createAnamorphicFlareTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(256, 64, 2, 256, 64, 252);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.18, 'rgba(170, 204, 255, 0.72)');
    g.addColorStop(0.55, 'rgba(68, 122, 255, 0.20)');
    g.addColorStop(1.0, 'rgba(68, 122, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 128);
    return new T.CanvasTexture(c);
  }

  function createSoftRadialTexture(r, g, b) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.56)`);
    grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0.14)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new T.CanvasTexture(c);
  }

  function initSubpageCamera() {
    const wrap = document.getElementById('subpageHero3d');
    const canvas = document.getElementById('subpage3dCanvas');
    const flashVeil = document.getElementById('subpageFlashVeil');
    if (!wrap || !canvas) return;

    const IS_COARSE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (window.innerWidth < 880 || IS_COARSE) ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    if (T.ACESFilmicToneMapping) renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;

    const scene = new T.Scene();

    if (typeof window.PEY_CREATE_STUDIO_ENV === 'function') {
      const studioEnv = window.PEY_CREATE_STUDIO_ENV(T, renderer);
      if (studioEnv) scene.environment = studioEnv;
    }

    const cam = new T.PerspectiveCamera(32, 1, 0.1, 40);
    cam.position.set(0, 0, 8.2);

    // Sculpted Obsidian Sinema Stüdyo 3 Nokta + Rim + Kicker Aydınlatması
    scene.add(new T.AmbientLight('#B4C8F2', 0.44));
    scene.add(new T.HemisphereLight('#CFE0FF', '#101B38', 0.60));

    const key = new T.DirectionalLight('#FFF4E2', 3.05);
    key.position.set(4.8, 6.0, 5.8);
    scene.add(key);

    const rim = new T.DirectionalLight('#4A7CFF', 4.1);
    rim.position.set(-5.2, 2.8, -2.6);
    scene.add(rim);

    const hair = new T.DirectionalLight('#F2DAA8', 2.3);
    hair.position.set(1.4, 5.0, 2.2);
    scene.add(hair);

    const fill = new T.DirectionalLight('#8AA8EA', 1.05);
    fill.position.set(-4.6, 1.4, 4.8);
    scene.add(fill);

    const kicker = new T.DirectionalLight('#F5DCAC', 2.5);
    kicker.position.set(5.6, 2.2, -3.2);
    scene.add(kicker);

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

    // Lens eksenine bağlı yumuşak iç içe volumetrik projeksiyon ışık konileri
    const beamGroup = new T.Group();
    rig.lensAxisGroup.add(beamGroup);

    const beamTex = createBeamConeTexture();
    const beamLayerSpecs = [
      { r: 2.05, h: 6.2, color: '#6E9BFF', baseOp: 0.024 },
      { r: 1.52, h: 5.9, color: '#8BB0FF', baseOp: 0.040 },
      { r: 1.05, h: 5.5, color: '#B5CEFF', baseOp: 0.068 },
      { r: 0.60, h: 5.0, color: '#E4EEFF', baseOp: 0.112 }
    ];
    const beamLayers = beamLayerSpecs.map((spec) => {
      const mat = new T.MeshBasicMaterial({
        map: beamTex,
        color: spec.color,
        transparent: true,
        opacity: spec.baseOp,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide
      });
      const mesh = new T.Mesh(new T.ConeGeometry(spec.r, spec.h, 36, 1, true), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.z = 1.48 + spec.h * 0.5;
      beamGroup.add(mesh);
      return { mesh, mat, baseOp: spec.baseOp };
    });
    const outerCone = beamLayers[0].mesh;
    const outerConeMat = beamLayers[0].mat;

    const flareStreakMat = new T.MeshBasicMaterial({
      map: createAnamorphicFlareTexture(),
      color: '#C7DCFF',
      transparent: true,
      opacity: 0.52,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide
    });
    const lensFlareStreak = new T.Mesh(new T.PlaneGeometry(2.2, 0.22), flareStreakMat);
    lensFlareStreak.position.z = 1.56;
    beamGroup.add(lensFlareStreak);

    const flareGlowMat = new T.MeshBasicMaterial({
      map: createSoftRadialTexture(175, 208, 255),
      transparent: true,
      opacity: 0.40,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide
    });
    const lensFlareGlow = new T.Mesh(new T.PlaneGeometry(1.05, 1.05), flareGlowMat);
    lensFlareGlow.position.z = 1.55;
    beamGroup.add(lensFlareGlow);

    // 38 adet rafine ışık tozu partikülü
    const DUST_COUNT = 38;
    const dustBasePos = new Float32Array(DUST_COUNT * 3);
    const dustLivePos = new Float32Array(DUST_COUNT * 3);
    const dustPhases = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      const t = Math.random();
      const z = 1.80 + t * 4.5;
      const maxR = 0.20 + t * 1.25;
      const r = Math.sqrt(Math.random()) * maxR;
      const ang = Math.random() * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      dustBasePos[i * 3] = x;
      dustBasePos[i * 3 + 1] = y;
      dustBasePos[i * 3 + 2] = z;
      dustLivePos[i * 3] = x;
      dustLivePos[i * 3 + 1] = y;
      dustLivePos[i * 3 + 2] = z;
      dustPhases[i] = Math.random() * Math.PI * 2;
    }
    const dustGeo = new T.BufferGeometry();
    const dustAttr = new T.BufferAttribute(dustLivePos, 3);
    dustGeo.setAttribute('position', dustAttr);
    const dustMat = new T.PointsMaterial({
      map: createSoftRadialTexture(232, 240, 255),
      size: 0.068,
      color: '#E8F0FF',
      transparent: true,
      opacity: 0.44,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    beamGroup.add(new T.Points(dustGeo, dustMat));

    const lensSpot = new T.SpotLight('#82AAFF', 34, 22, Math.PI * 0.26, 0.72, 1.15);
    lensSpot.position.set(0, 0, 1.55);
    lensSpot.target.position.set(0, 0, 7.5);
    beamGroup.add(lensSpot);
    beamGroup.add(lensSpot.target);

    let w = 1440, h = 420, isMobile = false;
    let lastW = 0, lastH = 0;
    function resize(force) {
      const nw = wrap.clientWidth;
      const nh = wrap.clientHeight;
      if (!nw || !nh) return;
      if (!force && nw < 960 && nw === lastW && Math.abs(nh - lastH) < 120) return;
      lastW = nw;
      lastH = nh;
      w = nw;
      h = nh;
      isMobile = w < 880;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (isMobile || IS_COARSE) ? 1.5 : 2));
      renderer.setSize(w, h, false);
      cam.fov = isMobile ? 40 : 32;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      if (REDUCE) renderFrame(performance.now(), true);
    }
    window.addEventListener('resize', () => resize(false), { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => resize(true), 180), { passive: true });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      rafId = 0;
    }, false);
    canvas.addEventListener('webglcontextrestored', () => {
      resize(true);
      start();
    }, false);

    let mouseX = 0, mouseY = 0;
    let smoothMX = 0, smoothMY = 0;
    let flashTime = -999;
    let recoilZ = 0, recoilRX = 0;
    let beamFlashBoost = 0;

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
      beamFlashBoost = 1.0;
      if (flashVeil && !REDUCE) {
        flashVeil.classList.remove('is-flashing');
        void flashVeil.offsetWidth;
        flashVeil.classList.add('is-flashing');
      }
      if (window.PEY_MOTION && window.PEY_MOTION.pulseViewfinder) {
        window.PEY_MOTION.pulseViewfinder();
      }
    }
    if (flashVeil) {
      flashVeil.addEventListener('animationend', () => flashVeil.classList.remove('is-flashing'));
    }

    const raycaster = new T.Raycaster();
    const ndc = new T.Vector2();
    canvas.addEventListener('pointermove', (e) => {
      if (isMobile || e.pointerType === 'touch') return;
      const r = canvas.getBoundingClientRect();
      ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      raycaster.setFromCamera(ndc, cam);
      const hit = raycaster.intersectObject(camRoot, true).length > 0;
      canvas.dataset.camHover = hit ? '1' : '';
      canvas.style.cursor = hit ? 'pointer' : 'default';
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => {
      canvas.dataset.camHover = '';
      canvas.style.cursor = 'default';
    }, { passive: true });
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
      const zs = [-0.90, 2.08];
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
      const nowSec = now * 0.001;
      const damp = REDUCE ? 1 : 1 - Math.exp(-5.0 * dt);
      const dampRec = REDUCE ? 1 : 1 - Math.exp(-8.5 * dt);
      const dampBeam = REDUCE ? 1 : 1 - Math.exp(-6.0 * dt);

      if (REDUCE) {
        smoothMX = 0;
        smoothMY = 0;
        recoilZ = 0;
        recoilRX = 0;
        beamFlashBoost = 0;
      } else {
        smoothMX += (mouseX - smoothMX) * damp;
        smoothMY += (mouseY - smoothMY) * damp;
        recoilZ += (0 - recoilZ) * dampRec;
        recoilRX += (0 - recoilRX) * dampRec;
        beamFlashBoost += (0 - beamFlashBoost) * dampBeam;
      }
      recoilGroup.position.z = recoilZ;
      recoilGroup.rotation.x = recoilRX;

      const wrapRect = wrap.getBoundingClientRect();
      const heroP = REDUCE ? 0 : clamp01(-wrapRect.top / Math.max(1, wrap.offsetHeight));

      if (rig.setFocusRack) {
        rig.setFocusRack(REDUCE ? 0 : heroP * 0.65 + beamFlashBoost * 0.45);
      }
      rig.setExplode(0, nowSec);
      rig.setDialSpin(REDUCE ? 0 : heroP * 2.2);

      let posX, posY, scaleVal, rotX, rotY;
      if (isMobile) {
        const camZ = 0.1;
        const visH = 2 * Math.tan((cam.fov * Math.PI / 180) / 2) * (cam.position.z - camZ);
        const navEl = document.getElementById('siteNav');
        const navH = navEl ? navEl.offsetHeight : 62;
        const targetScreenY = navH + 92;
        const ndcY = 1 - (targetScreenY / Math.max(1, h)) * 2;
        posX = 0;
        posY = ndcY * (visH / 2) + (REDUCE ? 0 : Math.sin(nowSec * 1.35) * 0.025);
        scaleVal = Math.min(0.45, (186 / Math.max(420, h)) * (visH / 2.42));
        rotX = 0.22 + heroP * 0.08;
        rotY = -0.46 + (REDUCE ? 0 : Math.sin(nowSec * 0.72) * 0.07) + heroP * 0.18;
      } else {
        const scrollDrift = Math.min(heroP * 0.28, 0.26);
        posX = (w > 1200 ? 2.15 : 1.78) + smoothMX * 0.12;
        posY = -0.14 - smoothMY * 0.08 - scrollDrift;
        scaleVal = 0.62;
        rotX = 0.06 - smoothMY * 0.10 + heroP * 0.10;
        rotY = -0.82 + smoothMX * 0.16 + heroP * 0.24;
      }

      camRoot.position.set(posX, posY, 0.1);
      camRoot.scale.setScalar(scaleVal);
      camRoot.rotation.set(rotX, rotY, 0);

      if (isMobile) {
        const eyEl = wrap.querySelector('.eyebrow');
        if (eyEl) {
          const eyLocalTop = eyEl.getBoundingClientRect().top - wrapRect.top;
          const b = getCameraScreenBounds();
          const maxAllowedBottom = eyLocalTop - 14;
          if (b.bottom > maxAllowedBottom && h > 0) {
            const camZ = 0.1;
            const visH = 2 * Math.tan((cam.fov * Math.PI / 180) / 2) * (cam.position.z - camZ);
            camRoot.position.y += ((b.bottom - maxAllowedBottom) / h) * visH;
          }
        }
      }

      const boostMul = 1 + beamFlashBoost * 1.15;
      const mobScale = isMobile ? 0.76 : 1.0;
      const shimmer = REDUCE ? 1 : 1 + Math.sin(nowSec * 2.2) * 0.05;
      beamLayers.forEach((layer) => {
        layer.mat.opacity = clamp01(layer.baseOp * mobScale * shimmer * boostMul);
      });
      flareStreakMat.opacity = clamp01(0.52 * mobScale * boostMul);
      flareGlowMat.opacity = clamp01(0.40 * mobScale * boostMul);
      dustMat.opacity = isMobile ? 0.28 : 0.44;
      lensSpot.intensity = 34 * boostMul;

      if (!REDUCE) {
        for (let i = 0; i < DUST_COUNT; i++) {
          const idx3 = i * 3;
          const ph = dustPhases[i];
          dustLivePos[idx3]     = dustBasePos[idx3]     + Math.sin(nowSec * 0.55 + ph) * 0.07;
          dustLivePos[idx3 + 1] = dustBasePos[idx3 + 1] + Math.cos(nowSec * 0.48 + ph * 1.3) * 0.07;
          dustLivePos[idx3 + 2] = dustBasePos[idx3 + 2] + Math.sin(nowSec * 0.35 + ph * 0.7) * 0.12;
        }
        dustAttr.needsUpdate = true;
      }

      const since = (now - flashTime) / 1000;
      const fEnv = !REDUCE && since >= 0 && since < 0.9 ? Math.pow(Math.max(0, 1 - since / 0.85), 2.8) : 0;
      rig.setFlashVisual(fEnv, nowSec);
      flashBurst.position.set(camRoot.position.x, camRoot.position.y + 1.5, camRoot.position.z + 1.2);
      flashBurst.intensity = fEnv * 32.0;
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
        viewport: { w, h, isMobile, pixelRatio: renderer.getPixelRatio() },
        beamActive: beamLayers.some((l) => l.mesh.visible && l.mat.opacity > 0.05),
        cameraYaw: camRoot.rotation.y
      };
    };

    window.__PEY_SUBPAGE_SNAPSHOT = () => {
      applyPose(performance.now());
      renderer.render(scene, cam);
      const out = document.createElement('canvas');
      out.width = wrap.clientWidth || 1440;
      out.height = wrap.clientHeight || 420;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#060A16';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(canvas, 0, 0, out.width, out.height);
      const head = wrap.querySelector('.subpage-hero-copy, .container');
      if (head) {
        const r = head.getBoundingClientRect();
        ctx.fillStyle = '#F7F5F0';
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
