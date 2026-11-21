/* ============================================================================
   Pey Medya — Gerçek 3D Kamera & Kusursuz Scroll-Driven Stüdyo Koreografisi
   (scroll-world-3d.js)
   - Kullanıcı tarafından sağlanan yüksek detaylı 3D kamera modeli + 2K PBR dokular
   - Kesintisiz Beat 1 (Tam kadraj kamera) -> Flash -> Beat 2 ("Peyderpey" duvar)
   - Yazı-kamera ve yazı-yazı çakışmasını önleyen katı koridor/plato zarfları
   - Bölüm 2: Eksenel ayrışan gerçek objektif halkaları + 11 yapraklı iris + CMOS sensör
   - Bölüm 3: Üst kadran animasyonları & dinamik gimbal açısal dönüş
   - Bölüm 4: Yükselen 4 kademeli "PEYDERPEY" mimari bloklar
   - Bölüm 5: 360° pirinç & kobalt yörünge halkaları
   ============================================================================ */
(() => {
  'use strict';

  const T = window.PEY_THREE;
  const track = document.getElementById('scrollyTrack');
  const sticky = document.getElementById('scrollySticky');
  const canvas = document.getElementById('worldCanvas');
  const flashVeil = document.getElementById('flashVeil');
  const siteNav = document.getElementById('siteNav');

  if (!T || !track || !sticky || !canvas || typeof window.PEY_BUILD_CAMERA_RIG !== 'function') return;

  const REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // DOM Elemanları
  const wallKicker = document.getElementById('wallKicker');
  const wallHeadline = document.getElementById('wallHeadline');
  const wallSub = document.getElementById('wallSub');
  const flashBtn = document.getElementById('triggerFlashBtn');
  const replayBtn = document.getElementById('replayIntroBtn');
  const prevBtn = document.getElementById('prevChapterBtn');
  const nextBtn = document.getElementById('nextChapterBtn');
  const hudCounter = document.getElementById('hudCounter');
  const trackFill = document.getElementById('hudTrackFill');
  const hudDots = Array.from(document.querySelectorAll('[data-ch-jump]'));
  const panels = Array.from(document.querySelectorAll('[data-ch-panel]'));
  const panelBoxes = panels.map((p) => p.querySelector('.chapter-box'));

  const CHAPTERS = [
    { name: 'Kadraj',    p: 0.05 },
    { name: 'Optik',     p: 0.30 },
    { name: 'Strateji',  p: 0.53 },
    { name: 'Peyderpey', p: 0.75 },
    { name: '360° Güç',  p: 0.95 }
  ];

  // Doğrulanmış "Peyderpey" duvar sloganları
  const SLOGANS = [
    {
      kicker: 'PEYDERPEY · MARKA FELSEFESİ',
      html: 'Peyderpey <em>büyür,</em><br>birlikte güçleniriz.',
      sub: 'Bir fikir. Bir strateji. Bir marka. Bir sonraki seviye.'
    },
    {
      kicker: 'PEYDERPEY · 360° STÜDYO',
      html: 'Peyderpey <em>daha</em> ileri.',
      sub: 'Fikirden sonuca sizi peyderpey taşıyoruz. Tek ekip, güçlü sonuç.'
    },
    {
      kicker: 'PEYDERPEY · DİJİTAL SİSTEM',
      html: 'Peyderpey <em>kazanç,</em><br>ölçülebilir sonuç.',
      sub: 'Sizi görünür kılmaktan fazlasını yapıp işletmenize değer katıyoruz.'
    }
  ];
  let sloganIdx = 0;

  function setSlogan(idx) {
    const s = SLOGANS[idx % SLOGANS.length];
    if (wallKicker) wallKicker.textContent = s.kicker;
    if (wallHeadline) wallHeadline.innerHTML = s.html;
    if (wallSub) wallSub.textContent = s.sub;
  }

  /* --------------------------------------------------------------------------
     1. STÜDYO ARKA DUVARI & DOKU ÜRETİCİLERİ
     -------------------------------------------------------------------------- */
  function createLightWallTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 1024, 1024);
    bg.addColorStop(0.0, '#FFFFFF');
    bg.addColorStop(0.5, '#F8F6F1');
    bg.addColorStop(1.0, '#ECE7DC');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = 'rgba(11, 18, 40, 0.025)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
    }
    for (let y = 0; y <= 1024; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    }
    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = T.RepeatWrapping || 1000;
    t.wrapT = T.RepeatWrapping || 1000;
    t.repeat.set(2, 2);
    return t;
  }

  function createSoftRadialTexture(r, g, b) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.55)`);
    grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.14)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new T.CanvasTexture(c);
  }

  function createStepPlaqueTexture(num, title) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#faf8f3';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(24, 50, 184, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#1832B8';
    ctx.font = '800 26px monospace';
    ctx.fillText(num, 22, 48);
    ctx.fillStyle = '#0B1228';
    ctx.font = '800 28px "Poppins", sans-serif';
    ctx.fillText(title, 22, 90);
    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  /* --------------------------------------------------------------------------
     2. THREE.JS RENDERER & STÜDYO AYDINLATMASI
     -------------------------------------------------------------------------- */
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(sticky.clientWidth || 1440, sticky.clientHeight || 900, false);
  renderer.shadowMap.enabled = true;
  if (T.PCFSoftShadowMap) renderer.shadowMap.type = T.PCFSoftShadowMap;
  if (T.ACESFilmicToneMapping) renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new T.Scene();
  scene.background = new T.Color('#F6F4EF');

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

  const viewCam = new T.PerspectiveCamera(32, 1.6, 0.1, 45);
  viewCam.position.set(0, 0, 9.0);

  scene.add(new T.AmbientLight('#FAF8F3', 1.7));
  scene.add(new T.HemisphereLight('#FFFFFF', '#DDD8CD', 1.35));

  const keyLight = new T.DirectionalLight('#FFFDF8', 3.0);
  keyLight.position.set(5.2, 6.6, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const fillLight = new T.DirectionalLight('#EEF2FF', 1.35);
  fillLight.position.set(-5.0, 2.2, 4.5);
  scene.add(fillLight);

  const rimLight = new T.DirectionalLight('#4868FF', 1.8);
  rimLight.position.set(-5.4, 3.2, -3.0);
  scene.add(rimLight);

  const floorBounce = new T.DirectionalLight('#EAE3D2', 1.0);
  floorBounce.position.set(0, -5, 2.5);
  scene.add(floorBounce);

  // Xenon Flaş Duvar Aydınlatması
  const wallFlashSpot = new T.SpotLight('#FFF8E8', 0, 28, Math.PI * 0.42, 0.55, 1.2);
  wallFlashSpot.position.set(0, 0.6, 2.8);
  wallFlashSpot.target.position.set(0, 0, -3.0);
  scene.add(wallFlashSpot);
  scene.add(wallFlashSpot.target);

  const flashBurstPoint = new T.PointLight('#FFF6D8', 0, 18, 1.5);
  flashBurstPoint.position.set(0, 1.4, 1.5);
  scene.add(flashBurstPoint);

  // Stüdyo Arka Duvarı
  const wallMesh = new T.Mesh(
    new T.PlaneGeometry(34, 20),
    new T.MeshStandardMaterial({
      map: createLightWallTexture(),
      roughness: 0.94,
      metalness: 0.02
    })
  );
  wallMesh.position.set(0, 0, -3.2);
  wallMesh.receiveShadow = true;
  scene.add(wallMesh);

  // Zemin Temas Gölgesi
  const contactPlane = new T.Mesh(
    new T.PlaneGeometry(6.2, 4.2),
    new T.MeshBasicMaterial({
      map: createSoftRadialTexture(15, 22, 42),
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    })
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.set(0, -1.65, 0.2);
  scene.add(contactPlane);

  /* --------------------------------------------------------------------------
     3. GERÇEK 3D KAMERA RİGİ + BÖLÜM 4 & 5 STÜDYO DEKORLARI
     -------------------------------------------------------------------------- */
  const rig = window.PEY_BUILD_CAMERA_RIG(T, renderer, () => {
    window.__PEY_CAMERA_READY = true;
    window.dispatchEvent(new CustomEvent('pey:camera-ready'));
  });
  const cameraRoot = rig.cameraRoot;
  const cameraImpulseGroup = rig.cameraImpulseGroup;
  scene.add(cameraRoot);

  // Bölüm 4: "PEYDERPEY" Yükselen 4 Basamaklı Stüdyo Kaidesi (Sol tarafta kameranın altında)
  const blocksGroup = new T.Group();
  scene.add(blocksGroup);
  const stepSpecs = [
    { num: '01', label: 'FİKİR',     h: 0.42, x: -0.96, matColor: '#EAE6DD' },
    { num: '02', label: 'STRATEJİ',  h: 0.68, x: -0.32, matColor: '#E2DDD2' },
    { num: '03', label: 'MARKA',     h: 0.96, x:  0.32, matColor: '#FFFFFF' },
    { num: '04', label: 'SEVİYE',    h: 1.26, x:  0.96, matColor: '#1832B8', isCobalt: true }
  ];
  const stepMeshes = stepSpecs.map((s) => {
    const g = new T.Group();
    const blockMat = new T.MeshStandardMaterial({
      color: s.matColor,
      roughness: s.isCobalt ? 0.28 : 0.65,
      metalness: s.isCobalt ? 0.35 : 0.08
    });
    const body = new T.Mesh(new T.RoundedBoxGeometry(0.56, s.h, 0.62, 3, 0.04), blockMat);
    body.position.y = s.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const trim = new T.Mesh(
      new T.BoxGeometry(0.58, 0.025, 0.64),
      new T.MeshStandardMaterial({ color: '#d9bd82', roughness: 0.25, metalness: 0.88 })
    );
    trim.position.y = s.h - 0.03;
    g.add(trim);

    const plaque = new T.Mesh(
      new T.PlaneGeometry(0.46, 0.23),
      new T.MeshBasicMaterial({ map: createStepPlaqueTexture(s.num, s.label) })
    );
    plaque.position.set(0, Math.max(0.18, s.h - 0.20), 0.315);
    g.add(plaque);

    g.position.set(s.x, 0, 0);
    blocksGroup.add(g);
    return g;
  });

  // Bölüm 5: 360° Pirinç & Kobalt Yörünge Halkaları (Sağ tarafta kamerayı çevreler)
  const ringsGroup = new T.Group();
  scene.add(ringsGroup);
  const ringMatGold = new T.MeshStandardMaterial({
    color: '#D4B476',
    roughness: 0.22,
    metalness: 0.9,
    transparent: true,
    opacity: 0
  });
  const ringMatCobalt = new T.MeshStandardMaterial({
    color: '#1832B8',
    roughness: 0.28,
    metalness: 0.72,
    transparent: true,
    opacity: 0
  });
  const ringOuter = new T.Mesh(new T.TorusGeometry(1.58, 0.015, 16, 108), ringMatGold);
  const ringInner = new T.Mesh(new T.TorusGeometry(1.30, 0.012, 16, 96), ringMatCobalt);
  ringsGroup.add(ringOuter, ringInner);

  const ringNodes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new T.Mesh(new T.SphereGeometry(0.044, 12, 12), i % 2 === 0 ? ringMatGold : ringMatCobalt);
    node.position.set(Math.cos(a) * 1.58, Math.sin(a) * 1.58, 0);
    ringOuter.add(node);
    ringNodes.push(node);
  }

  /* --------------------------------------------------------------------------
     4. EKRAN BOYUTU, SCROLL ENVELOPE VE HİÇBİR ÇAKIŞMA OLMAYAN KEYFRAME SİSTEMİ
     -------------------------------------------------------------------------- */
  let w = 1440, h = 900, isMobile = false;
  function handleResize() {
    w = sticky.clientWidth || window.innerWidth;
    h = sticky.clientHeight || window.innerHeight;
    isMobile = w < 780;
    renderer.setSize(w, h, false);
    viewCam.fov = isMobile ? 42 : 32;
    viewCam.aspect = w / Math.max(1, h);
    viewCam.updateProjectionMatrix();
  }
  window.addEventListener('resize', handleResize, { passive: true });
  handleResize();

  let pointerX = 0, pointerY = 0;
  let smoothPX = 0, smoothPY = 0;
  let targetScrollP = 0;
  let smoothScrollP = 0;
  let scrollVelocity = 0;
  let activeChapter = 0;

  let recoilZ = 0;
  let recoilRX = 0;

  let introStart = performance.now();
  let lastFrameNow = introStart;
  let flashTime = -999;
  let initialFlashFired = REDUCE;
  let waitingForPreloader = !REDUCE
    && document.documentElement.classList.contains('has-preloader')
    && !window.__PEY_PRELOADER_DONE;

  if (waitingForPreloader) {
    window.addEventListener('pey:preloader-done', () => {
      waitingForPreloader = false;
      introStart = performance.now();
    }, { once: true });
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function smoothstep(min, max, val) {
    if (max <= min) return val >= max ? 1 : 0;
    const x = Math.max(0, Math.min(1, (val - min) / (max - min)));
    return x * x * (3 - 2 * x);
  }

  let revealTimer = 0;
  function revealStageUI() {
    clearTimeout(revealTimer);
    sticky.classList.add('is-revealed');
    if (siteNav) siteNav.classList.add('is-revealed');
  }

  function fireFlash(cycleSlogan) {
    flashTime = performance.now();
    initialFlashFired = true;

    recoilZ = -0.15;
    recoilRX = -0.055;

    if (window.PEY_MOTION && window.PEY_MOTION.pulseViewfinder) {
      window.PEY_MOTION.pulseViewfinder();
    }

    if (cycleSlogan) {
      sloganIdx = (sloganIdx + 1) % SLOGANS.length;
      const targets = [wallKicker, wallHeadline, wallSub].filter(Boolean);
      if (!REDUCE && window.gsap && targets.length) {
        window.gsap.killTweensOf(targets);
        window.gsap.to(targets, {
          opacity: 0,
          y: -8,
          filter: 'blur(6px)',
          duration: 0.09,
          ease: 'power2.in',
          onComplete: () => {
            setSlogan(sloganIdx);
            window.gsap.fromTo(targets,
              { opacity: 0, y: 12, filter: 'blur(6px)' },
              { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.42, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity,filter' }
            );
          }
        });
      } else {
        setSlogan(sloganIdx);
      }
    }
    if (flashVeil && !REDUCE) {
      flashVeil.classList.remove('is-flashing');
      void flashVeil.offsetWidth;
      flashVeil.classList.add('is-flashing');
    }
    if (cycleSlogan || REDUCE || window.scrollY > 18) {
      revealStageUI();
    } else {
      clearTimeout(revealTimer);
      revealTimer = setTimeout(revealStageUI, 360);
    }
  }

  function replayIntro() {
    clearTimeout(revealTimer);
    sloganIdx = 0;
    setSlogan(0);
    initialFlashFired = false;
    flashTime = -999;
    introStart = performance.now();
    sticky.classList.remove('is-revealed');
    if (siteNav && window.scrollY < 40) siteNav.classList.remove('is-revealed');
    if (typeof window.PEY_SCROLL_TO === 'function') {
      window.PEY_SCROLL_TO(0, { duration: 0.9 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (REDUCE) revealStageUI();
  if (flashBtn) flashBtn.addEventListener('click', () => fireFlash(true));
  if (replayBtn) replayBtn.addEventListener('click', replayIntro);

  function computeScrollProgress() {
    const rect = track.getBoundingClientRect();
    const scrollable = track.offsetHeight - sticky.offsetHeight;
    if (scrollable <= 0) return 0;
    return clamp01(-rect.top / scrollable);
  }

  window.addEventListener('scroll', () => {
    targetScrollP = computeScrollProgress();
    if (!initialFlashFired && window.scrollY > 18) {
      fireFlash(false);
    }
    if (siteNav && window.scrollY > 36) siteNav.classList.add('is-revealed');
  }, { passive: true });
  targetScrollP = computeScrollProgress();

  function jumpToChapter(idx) {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    const ch = CHAPTERS[clamped];
    const scrollable = Math.max(0, track.offsetHeight - sticky.offsetHeight);
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const destTop = trackTop + ch.p * scrollable;
    if (typeof window.PEY_SCROLL_TO === 'function') {
      window.PEY_SCROLL_TO(destTop, { duration: 1.05 });
    } else {
      window.scrollTo({
        top: destTop,
        behavior: REDUCE ? 'auto' : 'smooth'
      });
    }
  }

  hudDots.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-ch-jump') || '0', 10);
      jumpToChapter(idx);
    });
  });
  if (prevBtn) prevBtn.addEventListener('click', () => {
    if (activeChapter > 0) jumpToChapter(activeChapter - 1);
  });
  if (nextBtn) nextBtn.addEventListener('click', () => {
    if (activeChapter < CHAPTERS.length - 1) jumpToChapter(activeChapter + 1);
    else {
      const refSec = document.getElementById('referanslar');
      if (refSec) {
        if (typeof window.PEY_SCROLL_TO === 'function') {
          window.PEY_SCROLL_TO(refSec, { offset: -72, duration: 1.1 });
        } else {
          refSec.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' });
        }
      }
    }
  });

  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    raycaster.setFromCamera(ndc, viewCam);
    if (raycaster.intersectObject(cameraRoot, true).length > 0) {
      fireFlash(true);
    }
  });

  sticky.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = sticky.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerY = -(((e.clientY - r.top) / r.height) * 2 - 1);
  }, { passive: true });

  // Her bölümün SADECE kendi platosunda görünmesini sağlayan katı scroll zarfları.
  // Geçiş koridorlarında ([0.15..0.22], [0.38..0.45], [0.61..0.68], [0.83..0.88]) TÜM paneller alfa=0'dır.
  const PANEL_ENVELOPES = [
    { in0: 0.00, in1: 0.00, out0: 0.11, out1: 0.15 }, // Ch 1: Kadraj (Sol)
    { in0: 0.22, in1: 0.25, out0: 0.35, out1: 0.38 }, // Ch 2: Optik (Sağ)
    { in0: 0.45, in1: 0.48, out0: 0.58, out1: 0.61 }, // Ch 3: Strateji (Sol)
    { in0: 0.68, in1: 0.71, out0: 0.80, out1: 0.83 }, // Ch 4: Peyderpey (Sağ)
    { in0: 0.88, in1: 0.91, out0: 1.10, out1: 1.20 }  // Ch 5: 360° Güç (Sol)
  ];

  function computePanelAlpha(idx, p, introTextGate) {
    const env = PANEL_ENVELOPES[idx];
    let a = 1;
    if (env.in1 > env.in0) a *= smoothstep(env.in0, env.in1, p);
    if (env.out1 > env.out0) a *= (1 - smoothstep(env.out0, env.out1, p));
    if (idx === 0) a *= introTextGate;
    return clamp01(a);
  }

  let lastHudCh = -1;
  const panelAlphas = [0, 0, 0, 0, 0];
  const scrollHint = document.getElementById('scrollHint');
  const rimCobalt = new T.Color('#4868FF');
  const rimGold = new T.Color('#DFC79F');
  const rimVibrant = new T.Color('#3858FF');
  let lastAppliedFov = viewCam.fov;

  function updateHUDAndPanels(p, introTextGate) {
    let ch = 0;
    if (p >= 0.855) ch = 4;
    else if (p >= 0.645) ch = 3;
    else if (p >= 0.415) ch = 2;
    else if (p >= 0.185) ch = 1;
    activeChapter = ch;

    if (trackFill) trackFill.style.width = `${(p * 100).toFixed(2)}%`;

    if (ch !== lastHudCh) {
      lastHudCh = ch;
      if (hudCounter) hudCounter.innerHTML = `0${ch + 1}<span>/ 05</span>`;
      if (window.PEY_MOTION && window.PEY_MOTION.setChapterMeta) {
        window.PEY_MOTION.setChapterMeta(ch);
      }
      hudDots.forEach((dot, i) => {
        const active = i === ch;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
      if (prevBtn) {
        prevBtn.style.visibility = ch === 0 ? 'hidden' : 'visible';
        if (ch > 0) {
          prevBtn.innerHTML = `<svg class="ico"><use href="#i-left"/></svg><span><em>0${ch}</em> <b>${CHAPTERS[ch - 1].name}</b></span>`;
        }
      }
      if (nextBtn) {
        if (ch < CHAPTERS.length - 1) {
          nextBtn.innerHTML = `<span><b>${CHAPTERS[ch + 1].name}</b> <em>Sonraki</em></span><svg class="ico"><use href="#i-right"/></svg>`;
        } else {
          nextBtn.innerHTML = `<span><b>Referanslar</b> <em>Keşfet</em></span><svg class="ico"><use href="#i-arrow"/></svg>`;
        }
      }
    }

    if (scrollHint) {
      const hideHint = p > 0.03 || !sticky.classList.contains('is-revealed');
      scrollHint.classList.toggle('is-hidden', hideHint);
    }

    panels.forEach((panel, i) => {
      const a = computePanelAlpha(i, p, introTextGate);
      panelAlphas[i] = a;
      const visible = a > 0.015;
      panel.style.opacity = a.toFixed(3);
      panel.style.visibility = visible ? 'visible' : 'hidden';
      panel.style.setProperty('--a', a.toFixed(4));
      panel.classList.toggle('is-visible', a > 0.55);
      const box = panelBoxes[i];
      if (box) {
        const dy = (1 - a) * 16;
        box.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
      }
    });
  }

  // Masaüstü ve mobil için plato-kilitlemeli kamera keyframe'leri
  function getTimelinePose(p) {
    const kfs = isMobile
      ? [
          { p: 0.00, x:  0.00, y: 0.92, z: -0.35, s: 0.48, rx: 0.06, ry: -0.22, rz:  0.00 },
          { p: 0.14, x:  0.00, y: 0.92, z: -0.35, s: 0.48, rx: 0.06, ry: -0.22, rz:  0.00 },
          { p: 0.23, x: -0.28, y: 0.95, z: -0.45, s: 0.42, rx: 0.12, ry:  0.56, rz: -0.02 },
          { p: 0.37, x: -0.28, y: 0.95, z: -0.45, s: 0.42, rx: 0.12, ry:  0.56, rz: -0.02 },
          { p: 0.46, x:  0.05, y: 0.88, z: -0.25, s: 0.48, rx: 0.32, ry: -0.34, rz: -0.04 },
          { p: 0.60, x:  0.05, y: 0.88, z: -0.25, s: 0.48, rx: 0.32, ry: -0.34, rz: -0.04 },
          { p: 0.68, x: -0.05, y: 1.15, z: -0.40, s: 0.43, rx: 0.08, ry:  0.52, rz:  0.02 },
          { p: 0.82, x: -0.05, y: 1.15, z: -0.40, s: 0.43, rx: 0.08, ry:  0.52, rz:  0.02 },
          { p: 0.89, x:  0.00, y: 0.92, z: -0.30, s: 0.48, rx: 0.06, ry: -0.28, rz:  0.00 },
          { p: 1.00, x:  0.00, y: 0.92, z: -0.30, s: 0.48, rx: 0.06, ry: -0.18, rz:  0.00 }
        ]
      : [
          // Ch 1 Sağ taraf (Panel 0 Solda)
          { p: 0.00, x:  1.95, y: -0.24, z:  0.00, s: 0.68, rx: 0.06, ry: -0.42, rz:  0.00 },
          { p: 0.14, x:  1.95, y: -0.24, z:  0.00, s: 0.68, rx: 0.06, ry: -0.42, rz:  0.00 },
          // Corridor 0->1 -> Ch 2 Sol taraf (Panel 1 Sağda, Optik Ayrışma)
          { p: 0.23, x: -2.14, y: -0.12, z: -0.10, s: 0.54, rx: 0.10, ry:  0.60, rz: -0.02 },
          { p: 0.37, x: -2.14, y: -0.12, z: -0.10, s: 0.54, rx: 0.10, ry:  0.60, rz: -0.02 },
          // Corridor 1->2 -> Ch 3 Sağ taraf (Panel 2 Solda, Üst Kadranlar)
          { p: 0.46, x:  1.92, y: -0.28, z:  0.12, s: 0.68, rx: 0.30, ry: -0.38, rz: -0.04 },
          { p: 0.60, x:  1.92, y: -0.28, z:  0.12, s: 0.68, rx: 0.30, ry: -0.38, rz: -0.04 },
          // Corridor 2->3 -> Ch 4 Sol taraf (Panel 3 Sağda, Peyderpey Bloklar)
          { p: 0.68, x: -1.96, y:  0.16, z:  0.04, s: 0.58, rx: 0.06, ry:  0.50, rz:  0.02 },
          { p: 0.82, x: -1.96, y:  0.16, z:  0.04, s: 0.58, rx: 0.06, ry:  0.50, rz:  0.02 },
          // Corridor 3->4 -> Ch 5 Sağ taraf (Panel 4 Solda, 360° Halkalar)
          { p: 0.89, x:  1.92, y: -0.24, z:  0.04, s: 0.64, rx: 0.05, ry: -0.34, rz:  0.00 },
          { p: 1.00, x:  1.92, y: -0.24, z:  0.04, s: 0.64, rx: 0.05, ry: -0.20, rz:  0.00 }
        ];

    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (p <= b.p) {
        const t = smoothstep(a.p, b.p, p);
        return {
          x:  lerp(a.x,  b.x,  t),
          y:  lerp(a.y,  b.y,  t),
          z:  lerp(a.z,  b.z,  t),
          s:  lerp(a.s,  b.s,  t),
          rx: lerp(a.rx, b.rx, t),
          ry: lerp(a.ry, b.ry, t),
          rz: lerp(a.rz, b.rz, t)
        };
      }
    }
    return kfs[kfs.length - 1];
  }

  /* --------------------------------------------------------------------------
     5. KUSURSUZ 60FPS DÖNGÜSÜ & HATA AYIKLAMA METRİKLERİ
     -------------------------------------------------------------------------- */
  const cornerVec = new T.Vector3();
  function getCameraScreenBounds() {
    cameraRoot.updateMatrixWorld(true);
    const xs = [-1.76, 1.28];
    const ys = [-0.92, 1.50];
    const zs = [-0.90, 2.08 + explodeT * 2.66];
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let iz = 0; iz < 2; iz++) {
          cornerVec.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(cameraRoot.matrixWorld).project(viewCam);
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

  let explodeT = 0;
  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView) start();
    }, { threshold: 0.01 }).observe(track);
  }

  // Render anlık sahne + DOM katmanlarını PNG DataURL olarak çıkarır (otomatik görsel test için)
  function captureCompositePng() {
    renderer.render(scene, viewCam);
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    ctx.drawImage(canvas, 0, 0, w, h);

    // Görünür .chapter-box metin kartlarını çiz
    panels.forEach((pEl, idx) => {
      const op = panelAlphas[idx];
      if (op <= 0.02) return;
      const box = panelBoxes[idx];
      if (!box) return;
      const r = box.getBoundingClientRect();
      ctx.save();
      ctx.globalAlpha = op;
      if (box.classList.contains('editorial-glass')) {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.strokeStyle = 'rgba(11,18,40,0.14)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(r.left, r.top, r.width, r.height);
        ctx.strokeRect(r.left, r.top, r.width, r.height);
      } else {
        ctx.strokeStyle = 'rgba(24,50,184,0.22)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(r.left, r.top, r.width, r.height);
        ctx.setLineDash([]);
      }
      // Başlık & metin önizlemesini gerçek DOM eleman konumlarına göre bas
      const kicker = box.querySelector('.chapter-kicker');
      const hEl = box.querySelector('.wall-headline');
      const lead = box.querySelector('.chapter-lead');
      if (kicker) {
        const kr = kicker.getBoundingClientRect();
        ctx.fillStyle = '#1832B8';
        ctx.font = '700 11px sans-serif';
        ctx.fillText(kicker.textContent.trim(), kr.left, kr.bottom - 2);
      }
      if (hEl) {
        const hr = hEl.getBoundingClientRect();
        ctx.fillStyle = '#0B1228';
        ctx.font = isMobile ? '800 22px sans-serif' : '800 36px sans-serif';
        const lines = (hEl.innerText || '').split('\n');
        lines.forEach((ln, li) => {
          ctx.fillText(ln.trim(), hr.left, hr.top + 32 + li * (isMobile ? 26 : 42));
        });
      }
      if (lead) {
        const lr = lead.getBoundingClientRect();
        ctx.fillStyle = '#3F4760';
        ctx.font = '400 13px sans-serif';
        ctx.fillText((lead.textContent || '').trim().slice(0, 68), lr.left, lr.top + 14);
      }
      ctx.restore();
    });

    // Üst ve alt HUD şerit sınırlarını görsel kontrol için çiz
    if (sticky.classList.contains('is-revealed')) {
      const topHud = document.querySelector('.chapter-hud-top');
      const botHud = document.querySelector('.chapter-hud-bottom');
      if (topHud) {
        const tr = topHud.getBoundingClientRect();
        ctx.fillStyle = 'rgba(246,244,239,0.86)';
        ctx.fillRect(0, tr.top - 6, w, tr.height + 12);
        ctx.fillStyle = '#0B1228';
        ctx.font = '600 12px sans-serif';
        ctx.fillText(`0${activeChapter + 1} / 05 · ${CHAPTERS[activeChapter].name}`, 60, tr.top + 20);
      }
      if (botHud) {
        const br = botHud.getBoundingClientRect();
        ctx.fillStyle = 'rgba(11,18,40,0.06)';
        ctx.fillRect(60, br.top, w - 120, br.height);
      }
    }

    // Kameranın ekran sınırlayıcı çerçevesini ince yeşil kesikli çizgiyle doğrula
    const cb = getCameraScreenBounds();
    if (cb) {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(cb.left, cb.top, cb.right - cb.left, cb.bottom - cb.top);
    }
    return out.toDataURL('image/png');
  }

  // Test ve hata ayıklama API'si (Otomatik sınır ve çakışma doğrulaması için)
  window.__PEY_DEBUG = {
    getState: () => ({
      smoothScrollP,
      targetScrollP,
      explodeT,
      activeChapter,
      initialFlashFired,
      panelAlphas: [...panelAlphas],
      cameraBounds: getCameraScreenBounds(),
      viewport: { w, h, isMobile }
    }),
    forceSettle: (pVal, elapsedOverrideMs) => {
      waitingForPreloader = false;
      if (window.PEY_MOTION && window.PEY_MOTION.dismissOverlays) {
        window.PEY_MOTION.dismissOverlays();
      }
      document.documentElement.classList.add('is-settling');
      smoothScrollP = pVal;
      targetScrollP = pVal;
      if (typeof elapsedOverrideMs === 'number') {
        introStart = performance.now() - elapsedOverrideMs;
        if (elapsedOverrideMs >= 1000) {
          initialFlashFired = true;
          revealStageUI();
        } else {
          initialFlashFired = false;
          flashTime = -999;
          sticky.classList.remove('is-revealed');
          if (siteNav) siteNav.classList.remove('is-revealed');
        }
      }
      tick(performance.now(), true);
      void document.body.offsetHeight;
      document.documentElement.classList.remove('is-settling');
    },
    captureCompositePng
  };

  let rafId = 0;
  function tick(now, manualStep) {
    if (!manualStep && (!inView || document.hidden)) {
      rafId = 0;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameNow) / 1000));
    lastFrameNow = now;
    if (waitingForPreloader && !manualStep) {
      introStart = now;
    }
    const elapsed = (now - introStart) / 1000;
    const nowSec = now * 0.001;

    const dampPtr = 1 - Math.exp(-5.0 * dt);
    const hasLenis = Boolean(window.PEY_MOTION && window.PEY_MOTION.lenis);
    const dampScr = REDUCE ? 1 : 1 - Math.exp(-(hasLenis ? 12.5 : 7.5) * dt);

    smoothPX += (pointerX - smoothPX) * dampPtr;
    smoothPY += (pointerY - smoothPY) * dampPtr;

    const prevP = smoothScrollP;
    smoothScrollP += (targetScrollP - smoothScrollP) * dampScr;
    const rawVel = (smoothScrollP - prevP) / dt;
    scrollVelocity = Math.max(-1.2, Math.min(1.2, rawVel * 0.18));

    if (!REDUCE && !waitingForPreloader && !initialFlashFired && elapsed >= 0.88 && targetScrollP < 0.02) {
      fireFlash(false);
    }

    const p = smoothScrollP;
    const heroSettledT = REDUCE ? 1 : smoothstep(0.92, 1.92, elapsed);
    const introInT = REDUCE ? 1 : smoothstep(0.0, 0.70, elapsed);
    const introTextGate = REDUCE ? 1 : smoothstep(0.70, 0.98, heroSettledT);

    // Sürekli & kesintisiz blend: scroll erken yapılırsa asla atlama olmaz
    const introPose = {
      x: isMobile ? 0 : -0.10,
      y: isMobile ? 0.10 : -0.16,
      z: isMobile ? 0.14 : 0.60,
      s: isMobile ? 0.74 : 0.92,
      rx: lerp(0.06, 0.02, introInT),
      ry: lerp(0.18, -0.08, introInT),
      rz: 0
    };
    const timelinePose = getTimelinePose(p);
    const effectiveBlend = REDUCE ? 1 : Math.max(heroSettledT, smoothstep(0.0, 0.07, p));

    const curX  = lerp(introPose.x,  timelinePose.x,  effectiveBlend);
    const curY  = lerp(introPose.y,  timelinePose.y,  effectiveBlend);
    const curZ  = lerp(introPose.z,  timelinePose.z,  effectiveBlend);
    const curS  = lerp(introPose.s,  timelinePose.s,  effectiveBlend);
    const curRX = lerp(introPose.rx, timelinePose.rx, effectiveBlend);
    const curRY = lerp(introPose.ry, timelinePose.ry, effectiveBlend);
    const curRZ = lerp(introPose.rz, timelinePose.rz, effectiveBlend);

    // --- BÖLÜM 02: OPTİK AYRIŞMA (p=0.38 öncesi tamamen kapanır) ---
    const openEnv = smoothstep(0.19, 0.27, p);
    const closeEnv = 1 - smoothstep(0.33, 0.385, p);
    explodeT = clamp01(openEnv * closeEnv);
    rig.setExplode(explodeT, nowSec);

    // --- BÖLÜM 03: ÜST KADRAN DÖNÜŞÜ ---
    rig.setDialSpin(p * Math.PI * 3.5);

    // --- BÖLÜM 04: YÜKSELEN PEYDERPEY BLOKLARI ---
    const blocksVisT = smoothstep(0.63, 0.71, p) * (1 - smoothstep(0.81, 0.86, p));
    blocksGroup.visible = blocksVisT > 0.01;
    if (blocksGroup.visible) {
      blocksGroup.position.set(
        isMobile ? 0.0 : -1.96,
        isMobile ? -0.32 : -1.78,
        -0.15
      );
      blocksGroup.scale.setScalar(isMobile ? 0.54 : 0.78);
      blocksGroup.rotation.y = 0.22 + smoothPX * 0.04;
      stepMeshes.forEach((m, idx) => {
        const stagger = smoothstep(idx * 0.14, 0.45 + idx * 0.14, blocksVisT);
        m.position.y = lerp(-2.4, 0, stagger);
      });
    }

    // --- BÖLÜM 05: 360° YÖRÜNGE HALKALARI ---
    const ringsVisT = smoothstep(0.84, 0.91, p);
    ringsGroup.visible = ringsVisT > 0.01;
    if (ringsGroup.visible) {
      ringsGroup.position.set(curX, curY + 0.08, curZ + 0.10);
      ringsGroup.scale.setScalar(Math.max(0.01, ringsVisT * (isMobile ? 0.62 : 0.92)));
      ringMatGold.opacity = ringsVisT * 0.82;
      ringMatCobalt.opacity = ringsVisT * 0.72;
      ringOuter.rotation.set(1.22 + Math.sin(nowSec * 0.6) * 0.06, 0.18, nowSec * 0.30);
      ringInner.rotation.set(1.76, -0.22 + Math.cos(nowSec * 0.5) * 0.06, -nowSec * 0.42);
    }

    const idleFloat = Math.sin(nowSec * 1.35) * 0.018;
    const idleRoll = Math.cos(nowSec * 1.05) * 0.008;
    const inertiaPitch = scrollVelocity * 0.03;

    cameraRoot.position.set(
      curX + smoothPX * 0.06,
      curY - smoothPY * 0.04 + idleFloat,
      curZ
    );
    cameraRoot.scale.setScalar(Math.max(0.001, curS));
    cameraRoot.rotation.set(
      curRX - smoothPY * 0.05 + inertiaPitch,
      curRY + smoothPX * 0.08,
      curRZ + idleRoll
    );

    contactPlane.position.x = curX;
    contactPlane.position.y = isMobile ? -0.45 : -1.55;
    contactPlane.scale.setScalar(curS * 1.1);

    // Deklanşör geri tepme yay sönümlemesi
    const dampRec = 1 - Math.exp(-8.5 * dt);
    recoilZ += (0 - recoilZ) * dampRec;
    recoilRX += (0 - recoilRX) * dampRec;
    cameraImpulseGroup.position.z = recoilZ;
    cameraImpulseGroup.rotation.x = recoilRX;

    const sinceFlash = (now - flashTime) / 1000;
    const flashEnv = sinceFlash >= 0 && sinceFlash < 1.0
      ? Math.pow(Math.max(0, 1 - sinceFlash / 0.95), 2.8)
      : 0;

    rig.setFlashVisual(flashEnv, nowSec);

    wallFlashSpot.position.set(cameraRoot.position.x, cameraRoot.position.y + 1.6, cameraRoot.position.z + 1.0);
    wallFlashSpot.intensity = (initialFlashFired ? 14 : 2) + flashEnv * 165;
    flashBurstPoint.position.set(cameraRoot.position.x, cameraRoot.position.y + 1.8, cameraRoot.position.z + 1.4);
    flashBurstPoint.intensity = flashEnv * 34;

    const goldMix = smoothstep(0.62, 0.72, p) * (1 - smoothstep(0.81, 0.87, p));
    const ch5Mix = smoothstep(0.84, 0.91, p);
    rimLight.color.copy(rimCobalt).lerp(rimGold, goldMix).lerp(rimVibrant, ch5Mix);
    rimLight.intensity = 1.8 + goldMix * 0.45 + ch5Mix * 0.5;

    updateHUDAndPanels(p, Math.max(introTextGate, smoothstep(0.0, 0.04, p)));

    const maxPanelAlpha = Math.max(...panelAlphas);
    const corridorFactor = (1 - maxPanelAlpha) * smoothstep(0.11, 0.16, p);
    const targetFov = (isMobile ? 42 : 32) + corridorFactor * (isMobile ? 1.0 : 1.8);
    if (Math.abs(targetFov - lastAppliedFov) > 0.01) {
      lastAppliedFov = targetFov;
      viewCam.fov = targetFov;
      viewCam.updateProjectionMatrix();
    }

    renderer.render(scene, viewCam);
    if (!manualStep) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function start() {
    if (!rafId) {
      lastFrameNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  document.addEventListener('visibilitychange', start);
  start();
})();
