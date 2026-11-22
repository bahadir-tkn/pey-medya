/* ============================================================================
   Pey Medya — Canlı Çekim Stüdyosu 3D Koreografisi (scroll-world-3d.js)
   - "Kamera ürün değil — Kamera yönetmen!"
   - Obsidian sinema platosu, 3 nokta stüdyo + güçlü kobalt/altın rim aydınlatma
   - Lens optik eksenine bağlı çok katmanlı volumetrik ışık konisi + anamorfik flare + toz partikülleri
   - Gerçek Pey Medya afişlerini taşıyan 3D prodüksiyon setleri:
     Sahne 01: Motor (Kameranın sahneyi aydınlatan ana çekimi)
     Sahne 02: Prodüksiyon (Kavisli 3D Storyboard Monitör Duvarı)
     Sahne 03: Strateji (Volumetrik ışık koridorunda 3D optik hedefleme nişangahı)
     Sahne 04: Peyderpey (4 basamaklı stüdyo mimarisi + altın yükseliş eğrisi + kristal küre)
     Sahne 05: 360° Güç (Yörüngede dönen 4 kampanya ekranı & kobalt/altın halkalar)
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
  const skipBtn = document.getElementById('skipStudioBtn');
  const prevBtn = document.getElementById('prevChapterBtn');
  const nextBtn = document.getElementById('nextChapterBtn');
  const trackFill = document.getElementById('hudTrackFill');
  const hudDots = Array.from(document.querySelectorAll('[data-ch-jump]'));
  const panels = Array.from(document.querySelectorAll('[data-ch-panel]'));
  const panelBoxes = panels.map((p) => p.querySelector('.chapter-box'));
  const takeToast = document.getElementById('takeToast');

  const CHAPTERS = [
    { name: 'Vizyon',      p: 0.05 },
    { name: 'Prodüksiyon', p: 0.30 },
    { name: 'Strateji',    p: 0.53 },
    { name: 'Peyderpey',   p: 0.75 },
    { name: '360° Güç',    p: 0.95 }
  ];

  // Doğrulanmış "Peyderpey" duvar sloganları
  const SLOGANS = [
    {
      kicker: 'KADRAJ AÇILDI · PEYDERPEY',
      html: 'Peyderpey <em>büyür,</em><br>birlikte güçleniriz.',
      sub: 'Fikirle başlar. Doğru stratejiyle şekillenir, her adımda markanızı bir sonraki seviyeye taşırız.'
    },
    {
      kicker: 'CANLI ÇEKİM · 360° STÜDYO',
      html: 'Peyderpey <em>daha</em> ileri.',
      sub: 'Fikirden sonuca sizi peyderpey taşıyoruz. Tek ekip, güçlü sonuç.'
    },
    {
      kicker: 'ÖLÇÜLEBİLİR BÜYÜME · DİJİTAL SİSTEM',
      html: 'Peyderpey <em>kazanç,</em><br>kalıcı marka.',
      sub: 'Sizi görünür kılmaktan fazlasını yapıp işletmenize değer katıyoruz.'
    }
  ];
  let sloganIdx = 0;
  let takeCount = 1;
  let takeToastTimer = 0;

  function setSlogan(idx) {
    const s = SLOGANS[idx % SLOGANS.length];
    if (wallKicker) wallKicker.textContent = s.kicker;
    if (wallHeadline) wallHeadline.innerHTML = s.html;
    if (wallSub) wallSub.textContent = s.sub;
  }

  /* --------------------------------------------------------------------------
     1. OBSİDİAN SİNEMA STÜDYOSU DOKULARI & AFİŞ YÜKLEYİCİ
     -------------------------------------------------------------------------- */
  function createCinemaCycloramaTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');

    const rad = ctx.createRadialGradient(512, 460, 40, 512, 512, 680);
    rad.addColorStop(0.0, '#132048');
    rad.addColorStop(0.42, '#091024');
    rad.addColorStop(0.82, '#050914');
    rad.addColorStop(1.0, '#03050C');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 1024);

    // İnce stüdyo kadraj ızgarası
    ctx.strokeStyle = 'rgba(223, 199, 159, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
    }
    for (let y = 0; y <= 1024; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    }
    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function createBeamConeTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, 'rgba(255, 255, 255, 0.00)');
    g.addColorStop(0.06, 'rgba(255, 255, 255, 0.85)');
    g.addColorStop(0.18, 'rgba(255, 255, 255, 0.94)');
    g.addColorStop(0.42, 'rgba(255, 255, 255, 0.42)');
    g.addColorStop(0.70, 'rgba(255, 255, 255, 0.10)');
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
    grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.58)`);
    grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0.14)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new T.CanvasTexture(c);
  }

  function createStageFloorRingTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    const glow = ctx.createRadialGradient(256, 256, 12, 256, 256, 250);
    glow.addColorStop(0.0, 'rgba(72, 118, 255, 0.22)');
    glow.addColorStop(0.55, 'rgba(24, 50, 184, 0.08)');
    glow.addColorStop(1.0, 'rgba(6, 10, 22, 0.0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(223, 199, 159, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(256, 256, 188, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(98, 146, 255, 0.24)';
    ctx.setLineDash([8, 10]);
    ctx.beginPath(); ctx.arc(256, 256, 232, 0, Math.PI * 2); ctx.stroke();
    return new T.CanvasTexture(c);
  }

  function createStepPlaqueTexture(num, title, isCobalt) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = isCobalt ? '#122994' : '#0B1228';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = isCobalt ? 'rgba(223, 199, 159, 0.72)' : 'rgba(223, 199, 159, 0.38)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#DFC79F';
    ctx.font = '800 24px monospace';
    ctx.fillText(num, 22, 46);
    ctx.fillStyle = '#F7F5F0';
    ctx.font = '800 28px "Poppins", sans-serif';
    ctx.fillText(title, 22, 92);
    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function loadFrameTex(key, fallbackTitle) {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 400;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 320, 400);
    bg.addColorStop(0, '#0E1938');
    bg.addColorStop(1, '#060A16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 320, 400);
    ctx.strokeStyle = 'rgba(223, 199, 159, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 296, 376);
    ctx.fillStyle = '#DFC79F';
    ctx.font = '700 18px monospace';
    ctx.fillText('PEY MEDYA', 28, 56);
    ctx.fillStyle = '#F7F5F0';
    ctx.font = '800 26px "Poppins", sans-serif';
    ctx.fillText(fallbackTitle || 'STÜDYO', 28, 210);

    const tex = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;

    const src = window.PEY_STUDIO_FRAMES && window.PEY_STUDIO_FRAMES[key];
    if (src) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, 320, 400);
        tex.needsUpdate = true;
      };
      img.src = src;
    }
    return tex;
  }

  /* --------------------------------------------------------------------------
     2. THREE.JS RENDERER & OBSİDİAN SİNEMA AYDINLATMASI
     -------------------------------------------------------------------------- */
  const IS_COARSE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(sticky.clientWidth || 1440, sticky.clientHeight || 900, false);
  if (T.PCFSoftShadowMap) renderer.shadowMap.type = T.PCFSoftShadowMap;
  if (T.ACESFilmicToneMapping) renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new T.Scene();

  if (typeof window.PEY_CREATE_STUDIO_ENV === 'function') {
    const studioEnv = window.PEY_CREATE_STUDIO_ENV(T, renderer);
    if (studioEnv) scene.environment = studioEnv;
  }

  const viewCam = new T.PerspectiveCamera(32, 1.6, 0.1, 45);
  viewCam.position.set(0, 0, 9.0);

  // Sculpted Obsidian Sinema Aydınlatması (Koyu gövdeyi netleştirir, kenar hatlarını parlatır)
  scene.add(new T.AmbientLight('#B4C8F2', 0.44));
  scene.add(new T.HemisphereLight('#CFE0FF', '#101B38', 0.60));

  const keyLight = new T.DirectionalLight('#FFF4E2', 3.05);
  keyLight.position.set(4.8, 6.2, 6.0);
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  function applyRendererQuality(compact) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (compact || IS_COARSE) ? 1.5 : 2));
    const enableShadows = !(compact || IS_COARSE);
    renderer.shadowMap.enabled = enableShadows;
    keyLight.castShadow = enableShadows;
  }
  applyRendererQuality((sticky.clientWidth || window.innerWidth) < 780);

  const rimLight = new T.DirectionalLight('#4A7CFF', 4.2);
  rimLight.position.set(-5.2, 3.0, -2.8);
  scene.add(rimLight);

  const hairLight = new T.DirectionalLight('#F2DAA8', 2.3);
  hairLight.position.set(1.5, 5.2, 2.2);
  scene.add(hairLight);

  const fillLight = new T.DirectionalLight('#8AA8EA', 1.05);
  fillLight.position.set(-4.8, 1.4, 5.2);
  scene.add(fillLight);

  const kickerLight = new T.DirectionalLight('#F5DCAC', 2.6);
  kickerLight.position.set(5.6, 2.2, -3.2);
  scene.add(kickerLight);

  // Xenon Flaş Stüdyo Patlaması
  const wallFlashSpot = new T.SpotLight('#FFF8E8', 0, 28, Math.PI * 0.44, 0.6, 1.2);
  wallFlashSpot.position.set(0, 0.6, 2.8);
  wallFlashSpot.target.position.set(0, 0, -4.2);
  scene.add(wallFlashSpot);
  scene.add(wallFlashSpot.target);

  const flashBurstPoint = new T.PointLight('#FFF6D8', 0, 18, 1.5);
  flashBurstPoint.position.set(0, 1.4, 1.5);
  scene.add(flashBurstPoint);

  // Sert yatay ufuk çizgisi oluşturmayan radyal stüdyo zemin halkası & yumuşak temas gölgesi
  const stageRing = new T.Mesh(
    new T.PlaneGeometry(5.6, 5.6),
    new T.MeshBasicMaterial({
      map: createStageFloorRingTexture(),
      transparent: true,
      opacity: 0.42,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  );
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.set(0, -1.70, 0);
  scene.add(stageRing);

  const contactPlane = new T.Mesh(
    new T.PlaneGeometry(5.4, 3.8),
    new T.MeshBasicMaterial({
      map: createSoftRadialTexture(2, 4, 10),
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    })
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.set(0, -1.69, 0.2);
  scene.add(contactPlane);

  /* --------------------------------------------------------------------------
     3. GERÇEK 3D KAMERA + LENS EKSENİNE BAĞLI VOLUMETRİK IŞIK KONİSİ
     -------------------------------------------------------------------------- */
  const rig = window.PEY_BUILD_CAMERA_RIG(T, renderer, () => {
    window.__PEY_CAMERA_READY = true;
    window.dispatchEvent(new CustomEvent('pey:camera-ready'));
  });
  const cameraRoot = rig.cameraRoot;
  const cameraImpulseGroup = rig.cameraImpulseGroup;
  scene.add(cameraRoot);

  // Lens ekseni boyunca ilerleyen 4 katmanlı yumuşak kenarlı volumetrik projeksiyon konisi
  const beamGroup = new T.Group();
  rig.lensAxisGroup.add(beamGroup);

  const beamConeTex = createBeamConeTexture();
  const beamLayerSpecs = [
    { r: 2.25, h: 7.2, zOff: 1.50, color: '#6E99FF', baseOp: 0.026 },
    { r: 1.60, h: 6.8, zOff: 1.50, color: '#86B0FF', baseOp: 0.044 },
    { r: 1.06, h: 6.2, zOff: 1.48, color: '#B4D0FF', baseOp: 0.072 },
    { r: 0.58, h: 5.4, zOff: 1.48, color: '#DCEBFF', baseOp: 0.115 }
  ];
  const beamLayers = beamLayerSpecs.map((sp) => {
    const mat = new T.MeshBasicMaterial({
      map: beamConeTex,
      color: sp.color,
      transparent: true,
      opacity: sp.baseOp,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide
    });
    const mesh = new T.Mesh(new T.ConeGeometry(sp.r, sp.h, 40, 1, true), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.z = sp.zOff + sp.h / 2;
    beamGroup.add(mesh);
    return { mesh, mat, baseOp: sp.baseOp };
  });
  const outerCone = beamLayers[0].mesh;
  const outerConeMat = beamLayers[0].mat;

  // Anamorfik mercek çıkış parlaması
  const flareStreakMat = new T.MeshBasicMaterial({
    map: createAnamorphicFlareTexture(),
    color: '#C7DCFF',
    transparent: true,
    opacity: 0.56,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });
  const lensFlareStreak = new T.Mesh(new T.PlaneGeometry(2.5, 0.24), flareStreakMat);
  lensFlareStreak.position.z = 1.56;
  beamGroup.add(lensFlareStreak);

  const flareGlowMat = new T.MeshBasicMaterial({
    map: createSoftRadialTexture(175, 208, 255),
    transparent: true,
    opacity: 0.42,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });
  const lensFlareGlow = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), flareGlowMat);
  lensFlareGlow.position.z = 1.55;
  beamGroup.add(lensFlareGlow);

  // Konik ışık içinde süzülen 64 adet rafine stüdyo toz partikülü
  const DUST_COUNT = 64;
  const dustBasePos = new Float32Array(DUST_COUNT * 3);
  const dustLivePos = new Float32Array(DUST_COUNT * 3);
  const dustPhases = new Float32Array(DUST_COUNT);
  for (let i = 0; i < DUST_COUNT; i++) {
    const t = Math.random();
    const z = 1.85 + t * 5.55;
    const maxR = 0.24 + t * 1.45;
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
  const dustPosAttr = new T.BufferAttribute(dustLivePos, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustMat = new T.PointsMaterial({
    map: createSoftRadialTexture(232, 240, 255),
    size: 0.068,
    color: '#E8F0FF',
    transparent: true,
    opacity: 0.48,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const beamDust = new T.Points(dustGeo, dustMat);
  beamGroup.add(beamDust);

  // Lensle birlikte sahneyi tarayan gerçek Spotlight
  const lensSpotLight = new T.SpotLight('#82AAFF', 42, 24, Math.PI * 0.26, 0.72, 1.15);
  lensSpotLight.position.set(0, 0, 1.55);
  lensSpotLight.target.position.set(0, 0, 8.5);
  beamGroup.add(lensSpotLight);
  beamGroup.add(lensSpotLight.target);

  /* --------------------------------------------------------------------------
     4. 3D CANLI ÇEKİM SETLERİ (SAHNE 02, 03, 04, 05)
     -------------------------------------------------------------------------- */
  const slateFrameMat = new T.MeshStandardMaterial({
    color: '#0B1228',
    roughness: 0.35,
    metalness: 0.85
  });
  const goldTrimMat = new T.MeshStandardMaterial({
    color: '#DFC79F',
    roughness: 0.24,
    metalness: 0.90
  });
  const cobaltAccentMat = new T.MeshStandardMaterial({
    color: '#3C6BFF',
    emissive: '#1832B8',
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.65
  });

  function create3DPosterFrame(key, title, wCard, hCard) {
    const g = new T.Group();
    const backing = new T.Mesh(
      new T.RoundedBoxGeometry(wCard + 0.036, hCard + 0.044, 0.028, 2, 0.012),
      slateFrameMat
    );
    g.add(backing);

    const goldRim = new T.Mesh(
      new T.BoxGeometry(wCard + 0.048, hCard + 0.056, 0.012),
      goldTrimMat
    );
    goldRim.position.z = -0.005;
    g.add(goldRim);

    const tex = loadFrameTex(key, title);
    const faceMat = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1 });
    const face = new T.Mesh(new T.PlaneGeometry(wCard, hCard), faceMat);
    face.position.z = 0.016;
    g.add(face);
    return { group: g, faceMat };
  }

  // SETPIECE 2 (Sahne 02): Kavisli 3D Stüdyo Storyboard Duvarı (Gerçek afişler)
  const storyboardGroup = new T.Group();
  scene.add(storyboardGroup);
  const sbSpecs = [
    { key: 'kadraj',    title: 'KADRAJ',    x: -1.35, y: 1.08, z: -1.35, ry:  0.34 },
    { key: 'peyderpey', title: 'PEYDERPEY', x: -0.45, y: 1.24, z: -1.62, ry:  0.14 },
    { key: 'hizmet360', title: '360°',      x:  0.42, y: 1.02, z: -1.25, ry: -0.06 }
  ];
  const storyboardCards = sbSpecs.map((spec) => {
    const card = create3DPosterFrame(spec.key, spec.title, 0.72, 0.90);
    card.group.position.set(spec.x, spec.y, spec.z);
    card.group.rotation.y = spec.ry;
    card.baseY = spec.y;
    card.baseZ = spec.z;
    storyboardGroup.add(card.group);
    return card;
  });

  // SETPIECE 3 (Sahne 03): Optik Hedefleme Nişangah Düzlemleri (Işık koridoru içi)
  const reticleGroup = new T.Group();
  beamGroup.add(reticleGroup);

  const reticleCobaltMat = new T.MeshBasicMaterial({
    color: '#5C88FF',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const reticleGoldMat = new T.MeshBasicMaterial({
    color: '#DFC79F',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  });

  const reticleSpecs = [
    { z: 2.15, r: 0.56, tube: 0.005, mat: reticleCobaltMat, speed: 0.55 },
    { z: 2.90, r: 0.78, tube: 0.005, mat: reticleGoldMat,   speed: -0.42 },
    { z: 3.70, r: 1.02, tube: 0.005, mat: reticleCobaltMat, speed: 0.32 }
  ];
  const reticleRings = reticleSpecs.map((rs, idx) => {
    const rg = new T.Group();
    rg.position.z = rs.z;
    const ring = new T.Mesh(new T.TorusGeometry(rs.r, rs.tube, 10, 64), rs.mat);
    rg.add(ring);
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + idx * 0.35;
      const tick = new T.Mesh(new T.BoxGeometry(0.075, 0.008, 0.008), rs.mat);
      tick.position.set(Math.cos(ang) * rs.r, Math.sin(ang) * rs.r, 0);
      tick.rotation.z = ang;
      rg.add(tick);
    }
    reticleGroup.add(rg);
    return { group: rg, speed: rs.speed };
  });

  // SETPIECE 4 (Sahne 04): "PEYDERPEY" Mimarisi + Altın Yükseliş Eğrisi + Safir Kristal Küre
  const peyderpeyGroup = new T.Group();
  scene.add(peyderpeyGroup);

  const stepSpecs = [
    { num: '01', label: 'FİKİR',     h: 0.44, x: -0.96, isCobalt: false },
    { num: '02', label: 'STRATEJİ',  h: 0.72, x: -0.32, isCobalt: false },
    { num: '03', label: 'MARKA',     h: 1.02, x:  0.32, isCobalt: false },
    { num: '04', label: 'SEVİYE',    h: 1.34, x:  0.96, isCobalt: true  }
  ];
  const stepMeshes = stepSpecs.map((s) => {
    const g = new T.Group();
    const blockMat = new T.MeshStandardMaterial({
      color: s.isCobalt ? '#11225E' : '#0A1124',
      emissive: s.isCobalt ? '#122670' : '#060B1A',
      emissiveIntensity: s.isCobalt ? 0.28 : 0.12,
      roughness: 0.24,
      metalness: 0.78
    });
    const body = new T.Mesh(new T.RoundedBoxGeometry(0.56, s.h, 0.62, 3, 0.04), blockMat);
    body.position.y = s.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const trim = new T.Mesh(
      new T.BoxGeometry(0.58, 0.025, 0.64),
      goldTrimMat
    );
    trim.position.y = s.h - 0.025;
    g.add(trim);

    const plaque = new T.Mesh(
      new T.PlaneGeometry(0.46, 0.23),
      new T.MeshBasicMaterial({ map: createStepPlaqueTexture(s.num, s.label, s.isCobalt) })
    );
    plaque.position.set(0, Math.max(0.18, s.h - 0.20), 0.315);
    g.add(plaque);

    g.position.set(s.x, 0, 0);
    peyderpeyGroup.add(g);
    return g;
  });

  // Altın yükseliş eğrisi (monolit arkası / üstünden yükselir, yazıları kapatmaz)
  const curvePath = new T.QuadraticBezierCurve3(
    new T.Vector3(-1.26, 0.54, -0.04),
    new T.Vector3(0.0, 0.98, -0.04),
    new T.Vector3(1.12, 1.62, -0.04)
  );
  const goldCurveMat = new T.MeshStandardMaterial({
    color: '#F2DCAD',
    emissive: '#A68452',
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.92,
    transparent: true,
    opacity: 0.95
  });
  const goldCurveMesh = new T.Mesh(new T.TubeGeometry(curvePath, 48, 0.014, 10, false), goldCurveMat);
  peyderpeyGroup.add(goldCurveMesh);

  const crystalGroup = new T.Group();
  crystalGroup.position.set(0.96, 1.84, 0.08);
  const crystalSphere = new T.Mesh(
    new T.SphereGeometry(0.20, 28, 28),
    new T.MeshPhysicalMaterial({
      color: '#1738A8',
      emissive: '#0E2470',
      emissiveIntensity: 0.18,
      roughness: 0.03,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 1.0,
      iridescenceIOR: 1.45,
      transparent: true,
      opacity: 0.88
    })
  );
  crystalGroup.add(crystalSphere);

  const crystalHalo = new T.Mesh(
    new T.TorusGeometry(0.28, 0.008, 10, 40),
    goldTrimMat
  );
  crystalHalo.rotation.x = 1.1;
  crystalGroup.add(crystalHalo);
  peyderpeyGroup.add(crystalGroup);

  // SETPIECE 5 (Sahne 05): İnce Mimari 360° Yörünge Ekosistemi + 4 Kampanya Ekranı
  const orbitGroup = new T.Group();
  scene.add(orbitGroup);

  const ringMatGold = new T.MeshStandardMaterial({
    color: '#DFC79F',
    emissive: '#7A5E35',
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.9,
    transparent: true,
    opacity: 0
  });
  const ringMatCobalt = new T.MeshStandardMaterial({
    color: '#4876FF',
    emissive: '#1832B8',
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.72,
    transparent: true,
    opacity: 0
  });
  const ringOuter = new T.Mesh(new T.TorusGeometry(1.72, 0.006, 16, 108), ringMatGold);
  const ringInner = new T.Mesh(new T.TorusGeometry(1.44, 0.005, 16, 96), ringMatCobalt);
  orbitGroup.add(ringOuter, ringInner);

  const orbitTilesGroup = new T.Group();
  orbitGroup.add(orbitTilesGroup);
  const orbitFrameSpecs = [
    { key: 'hizmet360', title: '360°' },
    { key: 'meta',      title: 'META' },
    { key: 'yazilim',   title: 'YAZILIM' },
    { key: 'peyderpey', title: 'PEY' }
  ];
  const orbitTiles = orbitFrameSpecs.map((spec) => {
    const tile = create3DPosterFrame(spec.key, spec.title, 0.44, 0.55);
    orbitTilesGroup.add(tile.group);
    return tile;
  });

  /* --------------------------------------------------------------------------
     5. EKRAN BOYUTU, SCROLL ENVELOPE VE YÖNETMEN KAMERA KEYFRAME'LERİ
     -------------------------------------------------------------------------- */
  let w = 1440, h = 900, isMobile = false;
  let lastAppliedFov = 32;
  let lastResizeW = 0, lastResizeH = 0;

  function handleResize(force) {
    const nw = sticky.clientWidth || window.innerWidth;
    const nh = sticky.clientHeight || window.innerHeight;
    if (!force && nw < 960 && nw === lastResizeW && Math.abs(nh - lastResizeH) < 120) return;
    lastResizeW = nw;
    lastResizeH = nh;
    w = nw;
    h = nh;
    isMobile = w < 780;
    applyRendererQuality(isMobile);
    renderer.setSize(w, h, false);
    viewCam.fov = isMobile ? 42 : 32;
    lastAppliedFov = viewCam.fov;
    viewCam.aspect = w / Math.max(1, h);
    viewCam.updateProjectionMatrix();
  }
  window.addEventListener('resize', () => handleResize(false), { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(() => handleResize(true), 180), { passive: true });
  handleResize(true);

  let pointerX = 0, pointerY = 0;
  let smoothPX = 0, smoothPY = 0;
  let targetScrollP = 0;
  let smoothScrollP = 0;
  let scrollVelocity = 0;
  let activeChapter = 0;
  let setpieceActive = 'hero';

  let recoilZ = 0;
  let recoilRX = 0;
  let beamFlashBoost = 0;
  let focusPulse = 0;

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
      setTimeout(revealStageUI, 180);
    }, { once: true });
  } else if (!REDUCE) {
    setTimeout(revealStageUI, 180);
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

  function showTakeToast(msg) {
    if (!takeToast || !msg) return;
    clearTimeout(takeToastTimer);
    takeToast.textContent = msg;
    takeToast.classList.add('is-visible');
    takeToastTimer = setTimeout(() => {
      takeToast.classList.remove('is-visible');
    }, 2000);
  }

  function fireFlash(cycleSlogan) {
    flashTime = performance.now();
    initialFlashFired = true;

    recoilZ = -0.15;
    recoilRX = -0.055;
    beamFlashBoost = 1.0;
    focusPulse = 0.55;

    if (window.PEY_MOTION && window.PEY_MOTION.pulseViewfinder) {
      window.PEY_MOTION.pulseViewfinder();
    }

    if (cycleSlogan) {
      takeCount += 1;

      if (activeChapter === 0) {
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
        showTakeToast(`KADRAJ 0${sloganIdx + 1} / 03`);
      } else {
        showTakeToast('ODAK KİLİTLENDİ');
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
      revealTimer = setTimeout(revealStageUI, 180);
    }
  }

  function skipToContent() {
    const targetSec = document.getElementById('hizmetler-ozet') || document.getElementById('referanslar');
    if (!targetSec) return;
    if (typeof window.PEY_SCROLL_TO === 'function') {
      window.PEY_SCROLL_TO(targetSec, { offset: isMobile ? -64 : -72, duration: isMobile ? 0.78 : 1.05 });
    } else {
      targetSec.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' });
    }
  }

  if (REDUCE) revealStageUI();
  if (skipBtn) skipBtn.addEventListener('click', skipToContent);
  if (flashVeil) {
    flashVeil.addEventListener('animationend', () => flashVeil.classList.remove('is-flashing'));
  }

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
      window.PEY_SCROLL_TO(destTop, { duration: isMobile ? 0.72 : 1.05 });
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
      const targetSec = document.getElementById('hizmetler-ozet') || document.getElementById('referanslar');
      if (targetSec) {
        if (typeof window.PEY_SCROLL_TO === 'function') {
          window.PEY_SCROLL_TO(targetSec, { offset: -72, duration: 1.1 });
        } else {
          targetSec.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' });
        }
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const activeEl = document.activeElement;
    if (activeEl && /^(INPUT|TEXTAREA|SELECT)$/.test(activeEl.tagName)) return;
    if (document.querySelector('.lb.is-open')) return;
    const tr = track.getBoundingClientRect();
    if (tr.top > 80 || tr.bottom < window.innerHeight * 0.6) return;
    if (e.key === 'ArrowRight' && activeChapter < CHAPTERS.length - 1) {
      e.preventDefault();
      jumpToChapter(activeChapter + 1);
    } else if (e.key === 'ArrowLeft' && activeChapter > 0) {
      e.preventDefault();
      jumpToChapter(activeChapter - 1);
    }
  });

  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  canvas.addEventListener('pointermove', (e) => {
    if (isMobile || e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    raycaster.setFromCamera(ndc, viewCam);
    const hit = raycaster.intersectObject(cameraRoot, true).length > 0;
    canvas.dataset.camHover = hit ? '1' : '';
    canvas.style.cursor = hit ? 'pointer' : 'default';
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => {
    canvas.dataset.camHover = '';
    canvas.style.cursor = 'default';
  }, { passive: true });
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

  // Mobilde yatay kaydırma (swipe) ile bölümler arası akıcı geçiş
  let swActive = false, swX = 0, swY = 0, swT = 0;
  sticky.addEventListener('touchstart', (e) => {
    if (!isMobile || REDUCE || (e.touches && e.touches.length > 1) || document.querySelector('.lb.is-open')) {
      swActive = false;
      return;
    }
    if (e.target && e.target.closest && e.target.closest('.chapter-pills, .hud-track')) {
      swActive = false;
      return;
    }
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    swActive = true;
    swX = t.clientX;
    swY = t.clientY;
    swT = performance.now();
  }, { passive: true });
  sticky.addEventListener('touchend', (e) => {
    if (!swActive || !isMobile || REDUCE) return;
    swActive = false;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - swX;
    const dy = t.clientY - swY;
    const dt = performance.now() - swT;
    if (dt < 500 && Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) {
        if (activeChapter < CHAPTERS.length - 1) jumpToChapter(activeChapter + 1);
        else skipToContent();
      } else if (activeChapter > 0) {
        jumpToChapter(activeChapter - 1);
      }
    }
  }, { passive: true });

  // Her bölümün sadece kendi platosunda görünmesini sağlayan katı scroll zarfları
  const PANEL_ENVELOPES = [
    { in0: 0.00, in1: 0.00, out0: 0.11, out1: 0.15 }, // Ch 1: Motor (Sol)
    { in0: 0.22, in1: 0.25, out0: 0.35, out1: 0.38 }, // Ch 2: Prodüksiyon (Sağ)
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
          nextBtn.innerHTML = `<span><b>Hizmetler</b> <em>Keşfet</em></span><svg class="ico"><use href="#i-arrow"/></svg>`;
        }
      }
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

  // Yönetmen Kamera Keyframe'leri (Lens daima sahne metnine ve setlere yönelir)
  function getTimelinePose(p) {
    const isShortMobile = isMobile && h < 700;
    const rawKfs = isMobile
      ? [
          { p: 0.00, x:  0.14, y: 1.12, z: -0.22, s: 0.51, rx: 0.14, ry: -0.58, rz:  0.00 },
          { p: 0.14, x:  0.14, y: 1.12, z: -0.22, s: 0.51, rx: 0.14, ry: -0.58, rz:  0.00 },
          { p: 0.23, x: -0.24, y: 1.44, z: -0.32, s: 0.44, rx: 0.16, ry:  0.62, rz: -0.01 },
          { p: 0.37, x: -0.24, y: 1.44, z: -0.32, s: 0.44, rx: 0.16, ry:  0.62, rz: -0.01 },
          { p: 0.46, x:  0.20, y: 1.18, z: -0.26, s: 0.48, rx: 0.22, ry: -0.56, rz: -0.02 },
          { p: 0.60, x:  0.20, y: 1.18, z: -0.26, s: 0.48, rx: 0.22, ry: -0.56, rz: -0.02 },
          { p: 0.68, x: -0.22, y: 1.52, z: -0.36, s: 0.41, rx: 0.13, ry:  0.54, rz:  0.01 },
          { p: 0.82, x: -0.22, y: 1.52, z: -0.36, s: 0.41, rx: 0.13, ry:  0.54, rz:  0.01 },
          { p: 0.89, x:  0.04, y: 1.24, z: -0.30, s: 0.45, rx: 0.15, ry: -0.52, rz:  0.00 },
          { p: 1.00, x:  0.04, y: 1.24, z: -0.30, s: 0.45, rx: 0.15, ry: -0.46, rz:  0.00 }
        ]
      : [
          // Ch 1: Kamera Sağda, Lens SOLA (Ana Slogana) Nişan Alır
          { p: 0.00, x:  2.24, y: -0.18, z: -0.08, s: 0.62, rx: 0.05, ry: -0.82, rz:  0.00 },
          { p: 0.14, x:  2.24, y: -0.18, z: -0.08, s: 0.62, rx: 0.05, ry: -0.82, rz:  0.00 },
          // Ch 2: Kamera Solda, Lens SAĞA (Prodüksiyon & Storyboard) Çevrilir
          { p: 0.23, x: -2.26, y: -0.22, z: -0.08, s: 0.60, rx: 0.05, ry:  0.84, rz: -0.01 },
          { p: 0.37, x: -2.26, y: -0.22, z: -0.08, s: 0.60, rx: 0.05, ry:  0.84, rz: -0.01 },
          // Ch 3: Vinç Çekimi Sağda, Lens Aşağı-SOLA (Strateji) Bakar
          { p: 0.46, x:  2.24, y:  0.04, z: -0.04, s: 0.60, rx: 0.24, ry: -0.84, rz: -0.03 },
          { p: 0.60, x:  2.24, y:  0.04, z: -0.04, s: 0.60, rx: 0.24, ry: -0.84, rz: -0.03 },
          // Ch 4: Alt Açı Solda, Lens Yukarı-SAĞA (Peyderpey) Çeker
          { p: 0.68, x: -2.24, y:  0.22, z: -0.06, s: 0.56, rx: -0.04, ry: 0.80, rz:  0.02 },
          { p: 0.82, x: -2.24, y:  0.22, z: -0.06, s: 0.56, rx: -0.04, ry: 0.80, rz:  0.02 },
          // Ch 5: 360° Final Sağda, Lens SOLA (360° Güç) Bakar
          { p: 0.89, x:  2.22, y: -0.14, z: -0.06, s: 0.58, rx: 0.04, ry: -0.78, rz:  0.00 },
          { p: 1.00, x:  2.22, y: -0.14, z: -0.06, s: 0.58, rx: 0.04, ry: -0.70, rz:  0.00 }
        ];
    const kfs = isShortMobile
      ? rawKfs.map((k) => ({ ...k, y: k.y + 0.12, s: k.s * 0.82 }))
      : rawKfs;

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
     6. EKRAN SINIR DOĞRULAMA & DÖNGÜ
     -------------------------------------------------------------------------- */
  const cornerVec = new T.Vector3();
  function getCameraScreenBounds() {
    cameraRoot.updateMatrixWorld(true);
    const xs = [-1.76, 1.28];
    const ys = [-0.92, 1.50];
    const zs = [-0.90, 2.08];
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

  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView) start();
    }, { threshold: 0.01 }).observe(track);
  }

  function captureCompositePng() {
    renderer.render(scene, viewCam);
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#060A16';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0, w, h);

    panels.forEach((pEl, idx) => {
      const op = panelAlphas[idx];
      if (op <= 0.02) return;
      const box = panelBoxes[idx];
      if (!box) return;
      const r = box.getBoundingClientRect();
      ctx.save();
      ctx.globalAlpha = op;
      if (box.classList.contains('editorial-glass')) {
        ctx.fillStyle = 'rgba(9, 15, 34, 0.86)';
        ctx.strokeStyle = 'rgba(223, 199, 159, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(r.left, r.top, r.width, r.height);
        ctx.strokeRect(r.left, r.top, r.width, r.height);
      } else {
        ctx.strokeStyle = 'rgba(223, 199, 159, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(r.left, r.top, r.width, r.height);
        ctx.setLineDash([]);
      }
      const kicker = box.querySelector('.chapter-kicker');
      const hEl = box.querySelector('.wall-headline');
      const lead = box.querySelector('.chapter-lead');
      if (kicker) {
        const kr = kicker.getBoundingClientRect();
        ctx.fillStyle = '#8FB4FF';
        ctx.font = '700 11px sans-serif';
        ctx.fillText(kicker.textContent.trim(), kr.left, kr.bottom - 2);
      }
      if (hEl) {
        const hr = hEl.getBoundingClientRect();
        ctx.fillStyle = '#F7F5F0';
        ctx.font = isMobile ? '800 22px sans-serif' : '800 34px sans-serif';
        const lines = (hEl.innerText || '').split('\n');
        lines.forEach((ln, li) => {
          ctx.fillText(ln.trim(), hr.left, hr.top + 32 + li * (isMobile ? 26 : 40));
        });
      }
      if (lead) {
        const lr = lead.getBoundingClientRect();
        ctx.fillStyle = '#C4CFE6';
        ctx.font = '400 13px sans-serif';
        ctx.fillText((lead.textContent || '').trim().slice(0, 68), lr.left, lr.top + 14);
      }
      ctx.restore();
    });

    const cb = getCameraScreenBounds();
    if (cb) {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(cb.left, cb.top, cb.right - cb.left, cb.bottom - cb.top);
    }
    return out.toDataURL('image/png');
  }

  window.__PEY_DEBUG = {
    getState: () => ({
      smoothScrollP,
      targetScrollP,
      activeChapter,
      initialFlashFired,
      panelAlphas: [...panelAlphas],
      cameraBounds: getCameraScreenBounds(),
      viewport: { w, h, isMobile, pixelRatio: renderer.getPixelRatio() },
      beamActive: beamLayers.some((l) => l.mesh.visible && l.mat.opacity > 0.05),
      cameraYaw: cameraRoot.rotation.y,
      takeCount,
      setpieceActive
    }),
    forceSettle: (pVal, elapsedOverrideMs) => {
      waitingForPreloader = false;
      if (window.PEY_MOTION && window.PEY_MOTION.dismissOverlays) {
        window.PEY_MOTION.dismissOverlays();
      }
      if (flashVeil) flashVeil.classList.remove('is-flashing');
      flashTime = -999;
      beamFlashBoost = 0;
      focusPulse = 0;
      recoilZ = 0;
      recoilRX = 0;
      document.documentElement.classList.add('is-settling');
      smoothScrollP = pVal;
      targetScrollP = pVal;
      if (typeof elapsedOverrideMs === 'number') {
        introStart = performance.now() - elapsedOverrideMs;
        if (elapsedOverrideMs >= 800) {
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

  // Bölüm bazlı ışık & ışın renk paletleri
  const cHero = new T.Color('#82AAFF');
  const cProd = new T.Color('#6E9AFF');
  const cStrat = new T.Color('#3F72FF');
  const cPey = new T.Color('#EED29A');
  const cOrbit = new T.Color('#A8C4FF');
  const activeBeamColor = new T.Color('#82AAFF');

  const rimCobalt = new T.Color('#3C6BFF');
  const rimGold = new T.Color('#DFC79F');
  const rimVibrant = new T.Color('#4E82FF');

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
    const dampScr = REDUCE ? 1 : 1 - Math.exp(-((hasLenis || isMobile) ? 14.0 : 7.5) * dt);

    smoothPX += (pointerX - smoothPX) * dampPtr;
    smoothPY += (pointerY - smoothPY) * dampPtr;

    const prevP = smoothScrollP;
    smoothScrollP += (targetScrollP - smoothScrollP) * dampScr;
    const rawVel = (smoothScrollP - prevP) / dt;
    scrollVelocity = Math.max(-1.2, Math.min(1.2, rawVel * 0.18));

    if (!REDUCE && !waitingForPreloader && !initialFlashFired && elapsed >= 0.42 && targetScrollP < 0.02) {
      fireFlash(false);
    }

    const p = smoothScrollP;
    const heroSettledT = REDUCE ? 1 : smoothstep(0.32, 1.05, elapsed);
    const introInT = REDUCE ? 1 : smoothstep(0.0, 0.36, elapsed);
    const introTextGate = REDUCE ? 1 : smoothstep(0.45, 0.92, heroSettledT);

    const isShortMobile = isMobile && h < 700;
    const introPose = {
      x: 0,
      y: isMobile ? (isShortMobile ? 0.24 : 0.14) : -0.10,
      z: isMobile ? 0.16 : 0.72,
      s: isMobile ? (isShortMobile ? 0.62 : 0.70) : 0.88,
      rx: lerp(0.06, 0.03, introInT),
      ry: lerp(0.14, -0.05, introInT),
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

    // Daima bütün lens (parça dağılımı yok), canlı odak halkası & kadran hareketi
    const dampFocus = 1 - Math.exp(-5.0 * dt);
    focusPulse += (0 - focusPulse) * dampFocus;
    if (rig.setFocusRack) {
      rig.setFocusRack(p * 1.4 + focusPulse + Math.sin(nowSec * 0.9) * 0.04);
    }
    rig.setExplode(0, nowSec);
    rig.setDialSpin(p * Math.PI * 4.0);

    // --- SETPIECE 2: 3D STÜDYO STORYBOARD DUVARI (Sahne 02) ---
    const sbVisT = smoothstep(0.19, 0.26, p) * (1 - smoothstep(0.35, 0.41, p));
    storyboardGroup.visible = sbVisT > 0.01;
    if (storyboardGroup.visible) {
      storyboardGroup.position.set(
        isMobile ? 0.28 : 0.0,
        isMobile ? (isShortMobile ? 0.08 : -0.18) : 0.0,
        isMobile ? -0.08 : 0
      );
      storyboardGroup.scale.setScalar(isMobile ? (isShortMobile ? 0.52 : 0.64) : 1.0);
      storyboardCards.forEach((card, idx) => {
        const stag = smoothstep(idx * 0.12, 0.55 + idx * 0.12, sbVisT);
        card.group.position.y = lerp(card.baseY - 0.8, card.baseY, stag) + Math.sin(nowSec * 1.4 + idx * 1.3) * 0.035;
        card.group.position.z = card.baseZ + (1 - stag) * -0.4;
        card.faceMat.opacity = stag;
      });
    }

    // --- SETPIECE 3: OPTİK HEDEFLEME NİŞANGAHLARI (Sahne 03) ---
    const retVisT = smoothstep(0.42, 0.48, p) * (1 - smoothstep(0.58, 0.64, p));
    reticleGroup.visible = retVisT > 0.01;
    reticleGroup.scale.setScalar(isMobile ? 0.82 : 1.0);
    reticleCobaltMat.opacity = retVisT * 0.42;
    reticleGoldMat.opacity = retVisT * 0.38;
    if (reticleGroup.visible) {
      reticleRings.forEach((rr) => {
        rr.group.rotation.z = nowSec * rr.speed;
      });
    }

    // --- SETPIECE 4: PEYDERPEY MİMARİSİ + ALTIN EĞRİ + SAFİR KÜRE (Sahne 04) ---
    const peyVisT = smoothstep(0.64, 0.71, p) * (1 - smoothstep(0.81, 0.86, p));
    peyderpeyGroup.visible = peyVisT > 0.01;
    if (peyderpeyGroup.visible) {
      peyderpeyGroup.position.set(
        isMobile ? 0.0 : -1.82,
        isMobile ? (isShortMobile ? 0.06 : -0.14) : -1.72,
        isMobile ? -0.28 : -0.45
      );
      peyderpeyGroup.scale.setScalar(isMobile ? (isShortMobile ? 0.46 : 0.58) : 0.82);
      peyderpeyGroup.rotation.y = 0.28 + smoothPX * 0.04;
      stepMeshes.forEach((m, idx) => {
        const stagger = smoothstep(idx * 0.14, 0.45 + idx * 0.14, peyVisT);
        m.position.y = lerp(-2.4, 0, stagger);
      });
      goldCurveMat.opacity = peyVisT * 0.95;
      crystalGroup.position.y = 1.84 + Math.sin(nowSec * 1.8) * 0.04;
      crystalGroup.scale.setScalar(Math.max(0.01, peyVisT));
      crystalHalo.rotation.z = nowSec * 0.65;
    }

    // --- SETPIECE 5: 360° YÖRÜNGE EKOSİSTEMİ + 4 KAMPANYA EKRANI (Sahne 05) ---
    const orbitVisT = smoothstep(0.84, 0.91, p);
    orbitGroup.visible = orbitVisT > 0.01;
    if (orbitGroup.visible) {
      orbitGroup.position.set(curX, curY + 0.06, curZ - 0.05);
      orbitGroup.scale.setScalar(Math.max(0.01, orbitVisT * (isMobile ? (isShortMobile ? 0.54 : 0.64) : 0.90)));
      ringMatGold.opacity = orbitVisT * 0.85;
      ringMatCobalt.opacity = orbitVisT * 0.78;
      ringOuter.rotation.set(1.22 + Math.sin(nowSec * 0.6) * 0.06, 0.18, nowSec * 0.30);
      ringInner.rotation.set(1.76, -0.22 + Math.cos(nowSec * 0.5) * 0.06, -nowSec * 0.42);

      orbitTiles.forEach((tile, idx) => {
        const a = nowSec * 0.42 + (idx / orbitTiles.length) * Math.PI * 2;
        const rOrbit = isMobile ? 1.62 : 1.82;
        tile.group.position.set(
          Math.cos(a) * rOrbit,
          Math.sin(a * 1.0) * 0.42 + Math.cos(a * 2) * 0.06,
          Math.min(-0.22, Math.sin(a) * 0.55 - 0.55)
        );
        tile.group.rotation.y = isMobile ? Math.cos(a) * 0.26 : -a * 0.25;
        tile.faceMat.opacity = orbitVisT;
      });
    }

    // Aktif setpiece etiketi (test doğrulaması için)
    if (orbitVisT > 0.5) setpieceActive = 'orbit';
    else if (peyVisT > 0.5) setpieceActive = 'peyderpey';
    else if (retVisT > 0.5) setpieceActive = 'reticle';
    else if (sbVisT > 0.5) setpieceActive = 'storyboard';
    else setpieceActive = 'hero';

    // Canlı kamera pozisyonu & gimbal hareketi
    const idleFloat = Math.sin(nowSec * 1.35) * 0.016;
    const idleRoll = Math.cos(nowSec * 1.05) * 0.008;
    const inertiaPitch = scrollVelocity * 0.03;
    const mobYawBreath = (isMobile && !REDUCE) ? Math.sin(nowSec * 0.7) * 0.035 : 0;

    cameraRoot.position.set(
      curX + smoothPX * 0.05,
      curY - smoothPY * 0.04 + idleFloat,
      curZ
    );
    cameraRoot.scale.setScalar(Math.max(0.001, curS));
    cameraRoot.rotation.set(
      curRX - smoothPY * 0.05 + inertiaPitch,
      curRY + smoothPX * 0.08 + mobYawBreath,
      curRZ + idleRoll
    );

    stageRing.position.x = curX;
    contactPlane.position.x = curX;
    contactPlane.scale.setScalar(curS * 1.15);

    // Deklanşör geri tepme + volumetrik flaş darbesi
    const dampRec = 1 - Math.exp(-8.5 * dt);
    const dampBeam = 1 - Math.exp(-6.0 * dt);
    recoilZ += (0 - recoilZ) * dampRec;
    recoilRX += (0 - recoilRX) * dampRec;
    beamFlashBoost += (0 - beamFlashBoost) * dampBeam;
    cameraImpulseGroup.position.z = recoilZ;
    cameraImpulseGroup.rotation.x = recoilRX;

    // Bölüm bazlı volumetrik ışın rengi & yoğunluğu
    const tProd = smoothstep(0.16, 0.25, p);
    const tStrat = smoothstep(0.40, 0.49, p);
    const tPey = smoothstep(0.63, 0.72, p);
    const tOrb = smoothstep(0.84, 0.92, p);
    activeBeamColor.copy(cHero)
      .lerp(cProd, tProd)
      .lerp(cStrat, tStrat)
      .lerp(cPey, tPey)
      .lerp(cOrbit, tOrb);

    const introWarmup = REDUCE ? 1 : lerp(0.55, 1.0, smoothstep(0.0, 0.75, elapsed));
    const beamGate = smoothstep(0.24, 0.52, Math.abs(curRY));
    const shimmer = 1 + Math.sin(nowSec * 2.4) * 0.05;
    const boostMul = 1 + beamFlashBoost * 1.25;
    const mobBeamScale = isMobile ? 0.72 : 1.0;

    beamLayers.forEach((layer, idx) => {
      if (idx <= 1) layer.mat.color.copy(activeBeamColor);
      layer.mat.opacity = clamp01(layer.baseOp * beamGate * introWarmup * shimmer * boostMul * mobBeamScale);
    });
    flareStreakMat.opacity = clamp01((isMobile ? 0.40 : 0.48) * beamGate * introWarmup * boostMul);
    flareGlowMat.opacity = clamp01((isMobile ? 0.28 : 0.36) * beamGate * introWarmup * boostMul);
    dustMat.opacity = (isMobile ? 0.36 : 0.46) * beamGate * introWarmup;
    lensFlareStreak.scale.set(1 + beamFlashBoost * 0.45, 1 + beamFlashBoost * 0.35, 1);

    lensSpotLight.color.copy(activeBeamColor);
    lensSpotLight.intensity = 38 * beamGate * introWarmup * boostMul;

    const targetLightX = 50 + Math.sin(curRY) * 32;
    sticky.style.setProperty('--beam-x', `${targetLightX.toFixed(1)}%`);
    sticky.style.setProperty('--beam-y', `${(48 - curRX * 18).toFixed(1)}%`);
    sticky.style.setProperty('--beam-a', (0.28 * beamGate).toFixed(3));
    sticky.style.setProperty(
      '--beam-rgb',
      `${Math.round(activeBeamColor.r * 255)}, ${Math.round(activeBeamColor.g * 255)}, ${Math.round(activeBeamColor.b * 255)}`
    );

    // Konik ışık içindeki toz partiküllerini canlandır
    if (!REDUCE) {
      for (let i = 0; i < DUST_COUNT; i++) {
        const idx3 = i * 3;
        const ph = dustPhases[i];
        dustLivePos[idx3]     = dustBasePos[idx3]     + Math.sin(nowSec * 0.55 + ph) * 0.08;
        dustLivePos[idx3 + 1] = dustBasePos[idx3 + 1] + Math.cos(nowSec * 0.48 + ph * 1.3) * 0.08;
        dustLivePos[idx3 + 2] = dustBasePos[idx3 + 2] + Math.sin(nowSec * 0.35 + ph * 0.7) * 0.14;
      }
      dustPosAttr.needsUpdate = true;
    }

    // Flaş görseli
    const sinceFlash = (now - flashTime) / 1000;
    const flashEnv = sinceFlash >= 0 && sinceFlash < 1.0
      ? Math.pow(Math.max(0, 1 - sinceFlash / 0.95), 2.8)
      : 0;
    rig.setFlashVisual(flashEnv, nowSec);

    wallFlashSpot.position.set(cameraRoot.position.x, cameraRoot.position.y + 1.6, cameraRoot.position.z + 1.0);
    wallFlashSpot.intensity = flashEnv * 115;
    flashBurstPoint.position.set(cameraRoot.position.x, cameraRoot.position.y + 1.8, cameraRoot.position.z + 1.4);
    flashBurstPoint.intensity = flashEnv * 38;

    const goldRimMix = tPey * (1 - tOrb);
    rimLight.color.copy(rimCobalt).lerp(rimGold, goldRimMix).lerp(rimVibrant, tOrb);
    rimLight.intensity = 4.2 + goldRimMix * 0.8 + tOrb * 0.6;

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

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    rafId = 0;
  }, false);
  canvas.addEventListener('webglcontextrestored', () => {
    handleResize(true);
    start();
  }, false);

  document.addEventListener('visibilitychange', start);
  start();
})();
