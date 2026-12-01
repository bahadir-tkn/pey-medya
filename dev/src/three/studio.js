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

// Peyderpey döngüsü: basamaklar sırayla yanar, sonra hepsi yanık bekler ve döngü başa döner.
// Kaydırmaya bağlı değildir; kullanıcı ne kadar hızlı kaydırırsa kaydırsın sahne sakin kalır.
const CYCLE = 8.5;
const STEP_START = 0.8;
const STEP_EACH = 1.1;

export const SERVICES = [
  { icon: 'production', name: 'Prodüksiyon', href: 'hizmetler.html#produksiyon' },
  { icon: 'social', name: 'Sosyal medya', href: 'hizmetler.html#sosyal' },
  { icon: 'ads', name: 'Meta reklam', href: 'hizmetler.html#reklam' },
  { icon: 'identity', name: 'Kimlik', href: 'hizmetler.html#tasarim' },
  { icon: 'web', name: 'Web', href: 'hizmetler.html#web' },
  { icon: 'code', name: 'Yazılım', href: 'hizmetler.html#yazilim' },
];

export function createStudio(stage, { onStep, onHover } = {}) {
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
  const intro = { k: 1.5, el: -0.05, arch: 0, orb: 0, arrow: 0, particles: 0, done: false, at: 0 };
  const stepState = STEP_X.map(() => ({ v: 0 }));
  let activeStep = -2;
  let hovered = null;
  const camTarget = new Vector3(0, 1.5, -0.3);
  const tmp = new Vector3();
  const orbPos = SERVICES.map(() => new Vector3());

  // Kadraj: basamaklar + portal
  stage.setSubject(new Vector3(0, 1.75, -0.4), 2.95, 0.98);

  stage.onFrame((dt, time) => {
    set.update(dt, time);

    // Kamera: sabit kadraj, hafif süzülme ve parmak/fare ile çok az eğilme
    const drift = intro.done ? 1 : 0;
    const az = stage.pointer.x * 0.08 + Math.sin(time * 0.17) * 0.03 * drift;
    const el = 0.12 + intro.el - stage.pointer.y * 0.04 + Math.sin(time * 0.13) * 0.012 * drift;
    const dist = stage.frameDistance * intro.k;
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
    steps.forEach((st, i) => {
      st.scale.y = Math.max(0.0001, stepState[i].v);
      treads[i].visible = stepState[i].v > 0.98;
    });

    // Ok
    const segs = Math.floor(intro.arrow * TUBE_SEG);
    tube.geometry.setDrawRange(0, segs * RAD_SEG * 6);
    head.scale.setScalar(intro.arrow > 0.985 ? 1 : 0.0001);
    materials.gold.emissiveIntensity = 0.62 + Math.sin(time * 2.2) * 0.12;

    // Peyderpey döngüsü
    let stepIdx = -1;
    if (intro.done) {
      const tc = (time - intro.at) % CYCLE;
      stepIdx = tc < STEP_START ? -1 : Math.min(3, Math.floor((tc - STEP_START) / STEP_EACH));
    }
    if (stepIdx !== activeStep) {
      activeStep = stepIdx;
      if (onStep) onStep(stepIdx);
    }
    treads.forEach((t, i) => {
      const on = i <= activeStep ? (i === activeStep ? 2.4 : 0.9) : 0.14;
      t.material.emissiveIntensity += (on - t.material.emissiveIntensity) * (1 - Math.exp(-dt * 6));
    });

    // Küreler sahnenin çevresinde yavaşça döner
    orbs.forEach((o, i) => {
      const sc = SCATTER[i];
      const a1 = MathUtils.degToRad(sc.a) + time * 0.07;
      o.position.set(
        Math.sin(a1) * sc.r,
        sc.y + Math.sin(time * 0.9 + i * 1.7) * 0.14,
        Math.cos(a1) * sc.r + 0.1,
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
  function bindLabels(stepEls, orbEls = []) {
    stepEls.forEach((el, i) => {
      stage.addLabel(el, (v) => v.set(STEP_X[i], STEP_H[i] * Math.max(stepState[i].v, 0.0001) + 0.02, 0.78));
    });
    orbEls.forEach((el, i) => {
      stage.addLabel(el, (v) => v.copy(orbPos[i]).add(tmp.set(0, -0.64, 0)));
    });
  }

  function finishIntro() {
    intro.done = true;
    intro.at = stage.time;
    stage.startMonitoring(0.6);
  }

  function playIntro(skip = false) {
    if (skip) {
      Object.assign(intro, { k: 1, el: 0, arch: 1, orb: 1, arrow: 1, particles: 1 });
      stepState.forEach((st) => { st.v = 1; });
      finishIntro();
      return null;
    }
    const tl = gsap.timeline({ onComplete: finishIntro });
    tl.to(intro, { k: 1, el: 0, duration: 2.2, ease: 'expo.out' }, 0);
    tl.to(intro, { arch: 1, duration: 1.4, ease: 'expo.out' }, 0);
    stepState.forEach((st, i) => {
      tl.to(st, { v: 1, duration: 0.8, ease: 'power3.out' }, 0.3 + i * 0.14);
    });
    tl.to(intro, { arrow: 1, duration: 1.1, ease: 'power2.inOut' }, 0.9);
    tl.to(intro, { orb: 1, duration: 1, ease: 'back.out(1.7)' }, 0.85);
    tl.to(intro, { particles: 1, duration: 1.6, ease: 'none' }, 0.5);
    return tl;
  }

  return {
    bindLabels,
    playIntro,
    getHovered: () => (hovered ? SERVICES[hovered.userData.index] : null),
  };
}
