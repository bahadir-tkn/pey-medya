// Hizmetler ve iletişim sayfası sahneleri.
// orbit: kürsüdeki kemerin etrafında dönen 6 hizmet küresi (sürüklenebilir)
// portal: büyük parlayan kemer ve iletişim ikonlu cam küreler
import { Group, Mesh, Vector3, CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { createSet, archFrameGeometry, archSolidGeometry, glassOrb, setOrbQuality } from './parts.js';
import { SERVICES } from './studio.js';

function introState() {
  return { k: 1.45, el: -0.06, rise: 0, orb: 0, particles: 0, done: false };
}

function runIntro(intro, stage, skip) {
  if (skip) {
    Object.assign(intro, { k: 1, el: 0, rise: 1, orb: 1, particles: 1, done: true });
    return null;
  }
  const tl = gsap.timeline({ onComplete: () => { intro.done = true; stage.startMonitoring(0.6); } });
  tl.to(intro, { k: 1, el: 0, duration: 2.4, ease: 'expo.out' }, 0);
  tl.to(intro, { rise: 1, duration: 1.5, ease: 'expo.out' }, 0.05);
  tl.to(intro, { orb: 1, duration: 1.1, ease: 'back.out(1.7)' }, 0.55);
  tl.to(intro, { particles: 1, duration: 1.8, ease: 'none' }, 0.4);
  return tl;
}

function placeCamera(stage, target, az, el, k) {
  const dist = stage.frameDistance * k;
  const cosEl = Math.cos(el);
  stage.camera.position.set(
    target.x + Math.sin(az) * cosEl * dist,
    target.y + Math.sin(el) * dist,
    target.z + Math.cos(az) * cosEl * dist,
  );
  stage.camera.lookAt(target);
  return dist;
}

export function createOrbit(stage, { onHover } = {}) {
  const set = createSet(stage, { particleCount: 260 });
  const { materials } = set;
  const root = new Group();
  stage.scene.add(root);

  const podium = new Mesh(new CylinderGeometry(1.3, 1.4, 0.32, 72), materials.cream);
  podium.position.y = 0.16;
  podium.castShadow = podium.receiveShadow = true;
  const podium2 = new Mesh(new CylinderGeometry(0.92, 0.98, 0.24, 72), materials.sand);
  podium2.position.y = 0.44;
  podium2.castShadow = podium2.receiveShadow = true;
  const frame = new Mesh(archFrameGeometry(1.8, 1.05, 0.32, 0.36), materials.cream);
  frame.position.set(0, 0.56, 0);
  frame.castShadow = frame.receiveShadow = true;
  const glowArch = new Mesh(archSolidGeometry(1.3, 0.95, 0.12), materials.royal);
  glowArch.position.set(0, 0.56, -0.24);
  const backArch = new Mesh(archSolidGeometry(7.5, 2.6, 0.4, 0), materials.deep);
  backArch.position.set(0, 0, -5.5);
  const sideA = new Mesh(archSolidGeometry(2.2, 1.6, 0.3), materials.deep);
  sideA.position.set(-4.4, 0, -4.4);
  sideA.rotation.y = 0.45;
  const sideB = new Mesh(archSolidGeometry(2.0, 1.5, 0.3), materials.royal);
  sideB.position.set(4.0, 0, -2.4);
  sideB.rotation.y = -0.4;
  const rising = [podium, podium2, frame, glowArch, backArch, sideA, sideB];
  rising.forEach((m) => { m.userData.y = m.position.y; root.add(m); });
  set.glow.position.set(0, 1.4, -1.2);

  const orbs = SERVICES.map((s, i) => {
    const orb = glassOrb(materials, s.icon, 0.33);
    orb.userData.index = i;
    orb.userData.href = s.href.replace('hizmetler.html', '');
    orb.userData.sphere.userData.orb = orb;
    orb.scale.setScalar(0.0001);
    root.add(orb);
    return orb;
  });
  const spheres = orbs.map((o) => o.userData.sphere);
  stage.onTier((t) => setOrbQuality(orbs, materials, t.glass));
  setOrbQuality(orbs, materials, stage.tier.glass);

  const intro = introState();
  const target = new Vector3(0, 1.05, 0);
  const orbPos = orbs.map(() => new Vector3());
  let spin = 0;
  let spinVel = 0.16;
  let hovered = null;
  stage.setSubject(new Vector3(0, 1.15, 0), 2.75, 1.0);

  // Sürükleyerek çevir (dikey kaydırmayı engellemez: touch-action pan-y)
  let dragging = false;
  let lastX = 0;
  const host = stage.host;
  host.style.touchAction = 'pan-y';
  host.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointercancel', () => { dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    spin += dx * 0.006;
    spinVel = dx * 0.25;
  }, { passive: true });

  stage.onFrame((dt, time) => {
    set.update(dt, time);
    if (!dragging) spinVel += (0.16 - spinVel) * (1 - Math.exp(-dt * 1.5));
    spin += spinVel * dt;
    const drift = intro.done ? 1 : 0;
    const dist = placeCamera(
      stage, target,
      stage.pointer.x * 0.1 + Math.sin(time * 0.15) * 0.04 * drift,
      0.3 + intro.el - stage.pointer.y * 0.05,
      intro.k,
    );
    set.setFogForDistance(dist);
    rising.forEach((m, i) => { m.position.y = m.userData.y - (1 - intro.rise) * (4 + i * 0.35); });
    orbs.forEach((o, i) => {
      const a = (i / orbs.length) * Math.PI * 2 + spin;
      o.position.set(Math.sin(a) * 2.35, 1.3 + Math.sin(time * 1.1 + i * 1.3) * 0.1, Math.cos(a) * 2.35);
      orbPos[i].copy(o.position);
      const goal = (hovered === o ? 1.2 : 1) * intro.orb;
      o.userData.scaleNow += (goal - o.userData.scaleNow) * (1 - Math.exp(-dt * 10));
      o.scale.setScalar(Math.max(0.0001, o.userData.scaleNow));
      o.userData.iconMesh.quaternion.copy(stage.camera.quaternion);
    });
    set.state.particleMix = intro.particles;
    if (intro.done && !stage.coarse && stage.pointerInside) {
      const hit = stage.pick(spheres);
      const next = hit ? hit.userData.orb : null;
      if (next !== hovered) {
        hovered = next;
        if (onHover) onHover(hovered ? hovered.userData : null);
      }
    } else if (hovered) {
      hovered = null;
      if (onHover) onHover(null);
    }
  });

  return {
    bindLabels(els) {
      const off = new Vector3(0, -0.62, 0);
      els.forEach((el, i) => stage.addLabel(el, (v) => v.copy(orbPos[i]).add(off)));
    },
    playIntro: (skip) => runIntro(intro, stage, skip),
    getHovered: () => (hovered ? hovered.userData : null),
  };
}

export function createPortal(stage) {
  const set = createSet(stage, { particleCount: 260, poolColor: '#6A86FF' });
  const { materials } = set;
  const root = new Group();
  stage.scene.add(root);

  const frame = new Mesh(archFrameGeometry(3.6, 1.7, 0.55, 0.5), materials.cream);
  frame.position.set(0, 0, -0.9);
  frame.castShadow = frame.receiveShadow = true;
  const glowArch = new Mesh(archSolidGeometry(2.6, 1.55, 0.18), materials.royal);
  glowArch.position.set(0, 0, -1.45);
  const backArch = new Mesh(archSolidGeometry(8, 2.8, 0.4, 0), materials.deep);
  backArch.position.set(0, 0, -6);
  const stepA = new Mesh(new RoundedBoxGeometry(2.4, 0.22, 1.1, 3, 0.05), materials.cream);
  stepA.position.set(0, 0.11, 0.1);
  stepA.castShadow = stepA.receiveShadow = true;
  const stepB = new Mesh(new RoundedBoxGeometry(1.7, 0.22, 0.8, 3, 0.05), materials.sand);
  stepB.position.set(0, 0.33, -0.15);
  stepB.castShadow = stepB.receiveShadow = true;
  const rising = [frame, glowArch, backArch, stepA, stepB];
  rising.forEach((m) => { m.userData.y = m.position.y; root.add(m); });
  set.glow.position.set(0, 1.6, -0.6);
  set.glow.intensity = 9;

  const ICONS = [
    { icon: 'instagram', p: [-1.75, 1.75, 0.55] },
    { icon: 'mail', p: [1.8, 2.15, 0.35] },
    { icon: 'chat', p: [1.05, 0.95, 1.25] },
  ];
  const orbs = ICONS.map((d) => {
    const orb = glassOrb(materials, d.icon, 0.36);
    orb.userData.base = new Vector3(...d.p);
    orb.scale.setScalar(0.0001);
    root.add(orb);
    return orb;
  });
  stage.onTier((t) => setOrbQuality(orbs, materials, t.glass));
  setOrbQuality(orbs, materials, stage.tier.glass);

  const intro = introState();
  const target = new Vector3(0, 1.35, -0.4);
  stage.setSubject(new Vector3(0, 1.45, -0.4), 2.5, 1.0);

  stage.onFrame((dt, time) => {
    set.update(dt, time);
    const drift = intro.done ? 1 : 0;
    const dist = placeCamera(
      stage, target,
      stage.pointer.x * 0.12 + Math.sin(time * 0.16) * 0.06 * drift,
      0.2 + intro.el - stage.pointer.y * 0.05,
      intro.k,
    );
    set.setFogForDistance(dist);
    rising.forEach((m, i) => { m.position.y = m.userData.y - (1 - intro.rise) * (4 + i * 0.35); });
    orbs.forEach((o, i) => {
      const b = o.userData.base;
      o.position.set(b.x + Math.sin(time * 0.6 + i) * 0.08, b.y + Math.sin(time * 1.2 + i * 2) * 0.14, b.z);
      o.scale.setScalar(Math.max(0.0001, intro.orb));
      o.userData.iconMesh.quaternion.copy(stage.camera.quaternion);
    });
    set.state.particleMix = intro.particles;
    set.glow.intensity = 8 + Math.sin(time * 1.4) * 1.2;
  });

  return { playIntro: (skip) => runIntro(intro, stage, skip), bindLabels() {} };
}

