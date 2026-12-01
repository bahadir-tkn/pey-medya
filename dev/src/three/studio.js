// Ana sayfa sahnesi: kemerli stüdyo, peyderpey basamakları, yükselen ok ve
// içinde hizmet ikonları olan cam küreler. Kaydırma ilerlemesi kamerayı yönetir.
import {
  Group, Mesh, Vector3, CatmullRomCurve3, TubeGeometry, ConeGeometry, Quaternion,
  MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import {
  createSet, archFrameGeometry, archSolidGeometry, glassOrb, setOrbQuality, treadMaterial,
} from './parts.js';

const smooth = (u) => u * u * (3 - 2 * u);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => smooth(clamp01((x - a) / (b - a)));

// Kamera anahtar kareleri: p = kaydırma ilerlemesi, k = kadraj mesafesi çarpanı
// kp: dikey (telefon) ekranlarda kullanılan çarpan; yakın planlar metne taşmasın
const KEYS = [
  { p: 0.0, t: [0, 1.5, -0.3], az: 0.0, el: 0.12, k: 1.0, kp: 1.0 },
  { p: 0.24, t: [0, 1.5, -0.3], az: -0.14, el: 0.17, k: 0.96, kp: 0.98 },
  { p: 0.38, t: [-0.9, 1.0, 0.25], az: -0.5, el: 0.22, k: 0.82, kp: 0.86 },
  { p: 0.6, t: [0.9, 1.55, 0.25], az: 0.38, el: 0.3, k: 0.86, kp: 0.9 },
  { p: 0.74, t: [0, 2.05, 0.1], az: 0.22, el: 0.56, k: 0.98, kp: 1.02 },
  { p: 1.0, t: [0, 2.05, 0.1], az: 0.92, el: 0.64, k: 1.02, kp: 1.06 },
];

export const SERVICES = [
  { icon: 'production', name: 'Prodüksiyon', href: 'hizmetler.html#produksiyon' },
  { icon: 'social', name: 'Sosyal medya', href: 'hizmetler.html#sosyal' },
  { icon: 'ads', name: 'Meta reklam', href: 'hizmetler.html#reklam' },
  { icon: 'identity', name: 'Kimlik', href: 'hizmetler.html#tasarim' },
  { icon: 'web', name: 'Web', href: 'hizmetler.html#web' },
  { icon: 'code', name: 'Yazılım', href: 'hizmetler.html#yazilim' },
];

export function createStudio(stage, { onBeat, onStep, onHover } = {}) {
  const set = createSet(stage, { particleCount: 340 });
  const { materials } = set;
  const root = new Group();
  stage.scene.add(root);

  /* --- Kemerler --- */
  const arches = [];
  const addArch = (geo, mat, x, z, rotY = 0, cast = true) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, 0, z);
    m.rotation.y = rotY;
    m.castShadow = cast;
    m.receiveShadow = true;
    m.userData.baseY = 0;
    root.add(m);
    arches.push(m);
    return m;
  };
  addArch(archSolidGeometry(9.5, 3.4, 0.4, 0), materials.deep, 0, -7.2, 0, false);
  addArch(archSolidGeometry(3.7, 2.0, 0.28), materials.royal, 0, -3.25);
  addArch(archFrameGeometry(4.8, 2.25, 0.72, 0.56), materials.cream, 0, -2.25);
  addArch(archSolidGeometry(2.2, 1.7, 0.3), materials.deep, -5.4, -3.8, 0.5, false);
  addArch(archSolidGeometry(2.0, 1.55, 0.3), materials.royal, 4.45, -1.65, -0.32);
  addArch(archFrameGeometry(2.6, 1.9, 0.42, 0.4), materials.cream, 5.6, -4.2, -0.5);

  /* --- Peyderpey basamakları --- */
  const steps = [];
  const treads = [];
  const STEP_X = [-1.65, -0.55, 0.55, 1.65];
  const STEP_H = [0.45, 0.87, 1.29, 1.71];
  STEP_X.forEach((x, i) => {
    const h = STEP_H[i];
    const geo = new RoundedBoxGeometry(1.0, h, 1.0, 4, 0.06);
    geo.translate(0, h / 2, 0);
    const step = new Mesh(geo, i === 3 ? materials.sand : materials.cream);
    step.position.set(x, 0, 0.25);
    step.castShadow = true;
    step.receiveShadow = true;
    step.scale.y = 0.0001;
    root.add(step);
    steps.push(step);

    const tGeo = new RoundedBoxGeometry(0.94, 0.05, 0.94, 2, 0.02);
    const tread = new Mesh(tGeo, treadMaterial());
    tread.position.set(x, h + 0.012, 0.25);
    tread.receiveShadow = true;
    tread.visible = false;
    root.add(tread);
    treads.push(tread);
  });

  /* --- Yükselen ok --- */
  const curve = new CatmullRomCurve3([
    new Vector3(-2.55, 0.78, 0.95),
    new Vector3(-1.2, 1.05, 0.85),
    new Vector3(-0.05, 1.6, 0.75),
    new Vector3(1.0, 2.2, 0.65),
    new Vector3(1.95, 2.8, 0.58),
    new Vector3(2.5, 3.22, 0.52),
  ]);
  const TUBE_SEG = 180;
  const RAD_SEG = 10;
  const tube = new Mesh(new TubeGeometry(curve, TUBE_SEG, 0.032, RAD_SEG, false), materials.gold);
  tube.geometry.setDrawRange(0, 0);
  root.add(tube);
  const head = new Mesh(new ConeGeometry(0.095, 0.26, 24), materials.gold);
  const end = curve.getPoint(1);
  const tangent = curve.getTangent(1);
  head.position.copy(end).addScaledVector(tangent, 0.08);
  head.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), tangent));
  head.scale.setScalar(0.0001);
  root.add(head);

  /* --- Cam küreler --- */
  const SCATTER = [
    { a: -58, r: 2.55, y: 2.75 },
    { a: 58, r: 3.0, y: 2.45 },
    { a: -118, r: 2.7, y: 1.25 },
    { a: 116, r: 3.1, y: 1.3 },
    { a: -158, r: 3.0, y: 2.8 },
    { a: 162, r: 3.2, y: 1.7 },
  ];
  const orbs = SERVICES.map((s, i) => {
    const orb = glassOrb(materials, s.icon, 0.34);
    orb.userData.index = i;
    orb.userData.href = s.href;
    orb.userData.sphere.userData.orb = orb;
    orb.scale.setScalar(0.0001);
    root.add(orb);
    return orb;
  });
  const orbSpheres = orbs.map((o) => o.userData.sphere);

  stage.onTier((t) => setOrbQuality(orbs, materials, t.glass));
  setOrbQuality(orbs, materials, stage.tier.glass);

  /* --- Durum --- */
  const intro = { k: 1.5, el: -0.05, arch: 0, orb: 0, arrow: 0, particles: 0, done: false };
  const stepState = STEP_X.map(() => ({ v: 0 }));
  let progressTarget = 0;
  let progress = 0;
  let beat = -1;
  let activeStep = -2;
  let hovered = null;
  const camTarget = new Vector3();
  const tmp = new Vector3();
  const orbPos = SERVICES.map(() => new Vector3());

  // Kadraj: basamaklar + portal
  stage.setSubject(new Vector3(0, 1.75, -0.4), 2.95, 0.98);

  function cameraAt(p) {
    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const u = smooth(clamp01((p - a.p) / (b.p - a.p)));
    camTarget.set(
      MathUtils.lerp(a.t[0], b.t[0], u),
      MathUtils.lerp(a.t[1], b.t[1], u),
      MathUtils.lerp(a.t[2], b.t[2], u),
    );
    const portrait = stage.width / stage.height < 0.9;
    return {
      az: MathUtils.lerp(a.az, b.az, u),
      el: MathUtils.lerp(a.el, b.el, u),
      k: portrait ? MathUtils.lerp(a.kp, b.kp, u) : MathUtils.lerp(a.k, b.k, u),
    };
  }

  stage.onFrame((dt, time) => {
    set.update(dt, time);
    progress += (progressTarget - progress) * (1 - Math.exp(-dt * 7));
    if (dt === 0) progress = progressTarget;
    const p = progress;

    // Kamera
    const c = cameraAt(p);
    const drift = intro.done ? 1 : 0;
    const az = c.az + stage.pointer.x * 0.08 + Math.sin(time * 0.17) * 0.025 * drift;
    const el = c.el + intro.el - stage.pointer.y * 0.04 + Math.sin(time * 0.13) * 0.012 * drift;
    const dist = stage.frameDistance * c.k * intro.k;
    const cosEl = Math.cos(el);
    stage.camera.position.set(
      camTarget.x + Math.sin(az) * cosEl * dist,
      camTarget.y + Math.sin(el) * dist,
      camTarget.z + Math.cos(az) * cosEl * dist,
    );
    stage.camera.lookAt(camTarget);
    set.setFogForDistance(dist);

    // Kemerler ve basamaklar (giriş animasyonu)
    arches.forEach((m, i) => { m.position.y = (1 - intro.arch) * (-5.5 - i * 0.4); });
    steps.forEach((s, i) => {
      s.scale.y = Math.max(0.0001, stepState[i].v);
      treads[i].visible = stepState[i].v > 0.98;
    });

    // Ok
    const segs = Math.floor(intro.arrow * TUBE_SEG);
    tube.geometry.setDrawRange(0, segs * RAD_SEG * 6);
    head.scale.setScalar(intro.arrow > 0.985 ? 1 : 0.0001);
    materials.gold.emissiveIntensity = 0.62 + Math.sin(time * 2.2) * 0.12;

    // Basamak vurgusu (2. bölüm)
    const nextBeat = p < 0.3 ? 0 : p < 0.68 ? 1 : 2;
    if (nextBeat !== beat) {
      beat = nextBeat;
      if (onBeat) onBeat(beat);
    }
    const stepIdx = beat === 1 ? Math.max(0, Math.min(3, Math.floor((p - 0.34) / 0.07))) : -1;
    if (stepIdx !== activeStep) {
      activeStep = stepIdx;
      if (onStep) onStep(stepIdx);
    }
    treads.forEach((t, i) => {
      const on = beat === 1 ? (i <= activeStep ? (i === activeStep ? 2.4 : 0.9) : 0.12) : beat === 2 ? 0.7 : 0.14;
      t.material.emissiveIntensity += (on - t.material.emissiveIntensity) * (1 - Math.exp(-dt * 6));
    });

    // Küreler: dağınıktan halkaya
    const ring = sstep(0.64, 0.8, p);
    const ringRot = (p - 0.64) * 2.6 + time * 0.06;
    orbs.forEach((o, i) => {
      const s = SCATTER[i];
      const a1 = MathUtils.degToRad(s.a) + time * 0.07;
      const sx = Math.sin(a1) * s.r;
      const sz = Math.cos(a1) * s.r + 0.1;
      const sy = s.y + Math.sin(time * 0.9 + i * 1.7) * 0.14;
      const a2 = (i / 6) * Math.PI * 2 + ringRot;
      const rx = Math.sin(a2) * 2.55;
      const rz = Math.cos(a2) * 2.55 + 0.1;
      const ry = 2.55 + Math.sin(time * 1.1 + i) * 0.06;
      o.position.set(
        MathUtils.lerp(sx, rx, ring),
        MathUtils.lerp(sy, ry, ring),
        MathUtils.lerp(sz, rz, ring),
      );
      orbPos[i].copy(o.position);
      const target = (hovered === o ? 1.2 : 1) * intro.orb;
      o.userData.scaleNow += (target - o.userData.scaleNow) * (1 - Math.exp(-dt * 10));
      o.scale.setScalar(Math.max(0.0001, o.userData.scaleNow));
      o.userData.iconMesh.quaternion.copy(stage.camera.quaternion);
    });

    set.state.particleMix = intro.particles;

    // Masaüstünde küre üzerine gelme
    if (intro.done && stage.pointerInside && !stage.coarse) {
      const hit = stage.pick(orbSpheres);
      const next = hit ? hit.userData.orb : null;
      if (next !== hovered) {
        hovered = next;
        if (onHover) onHover(hovered ? SERVICES[hovered.userData.index] : null);
      }
    } else if (hovered && !stage.pointerInside) {
      hovered = null;
      if (onHover) onHover(null);
    }
  });

  // HTML etiketleri her karede 3D konumlarına bağlanır
  function bindLabels(stepEls, orbEls) {
    stepEls.forEach((el, i) => {
      stage.addLabel(el, (v) => v.set(STEP_X[i], STEP_H[i] * Math.max(stepState[i].v, 0.0001) + 0.02, 0.78));
    });
    orbEls.forEach((el, i) => {
      stage.addLabel(el, (v) => v.copy(orbPos[i]).add(tmp.set(0, -0.64, 0)));
    });
  }

  function playIntro(skip = false) {
    if (skip) {
      intro.k = 1;
      intro.el = 0;
      intro.arch = 1;
      stepState.forEach((st) => { st.v = 1; });
      intro.orb = 1;
      intro.arrow = 1;
      intro.particles = 1;
      intro.done = true;
      return;
    }
    const tl = gsap.timeline({ onComplete: () => { intro.done = true; stage.startMonitoring(0.6); } });
    tl.to(intro, { k: 1, el: 0, duration: 2.6, ease: 'expo.out' }, 0);
    tl.to(intro, { arch: 1, duration: 1.6, ease: 'expo.out' }, 0);
    stepState.forEach((st, i) => {
      tl.to(st, { v: 1, duration: 0.85, ease: 'power3.out' }, 0.35 + i * 0.16);
    });
    tl.to(intro, { arrow: 1, duration: 1.3, ease: 'power2.inOut' }, 1.05);
    tl.to(intro, { orb: 1, duration: 1.1, ease: 'back.out(1.7)' }, 1.0);
    tl.to(intro, { particles: 1, duration: 2, ease: 'none' }, 0.6);
    return tl;
  }

  return {
    setProgress(p) { progressTarget = clamp01(p); },
    jumpProgress(p) { progressTarget = progress = clamp01(p); },
    bindLabels,
    playIntro,
    getHovered: () => (hovered ? SERVICES[hovered.userData.index] : null),
  };
}
