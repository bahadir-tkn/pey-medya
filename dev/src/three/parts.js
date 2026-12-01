// Sahne parçaları: kemer geometrisi, ikon dokuları, malzemeler, zemin/ışık/parçacık seti.
import {
  Shape, ExtrudeGeometry, CanvasTexture, SRGBColorSpace, MeshStandardMaterial,
  MeshPhysicalMaterial, MeshBasicMaterial, DoubleSide, Color, Group, Mesh, PlaneGeometry,
  CircleGeometry, HemisphereLight, DirectionalLight, PointLight, BufferGeometry,
  Float32BufferAttribute, Points, PointsMaterial, AdditiveBlending, Fog, SphereGeometry,
} from 'three';
import { displayColor, PALETTE } from './color.js';

/* ---------- Kemer geometrisi ---------- */
// Dış genişlik w, düz bacak yüksekliği legH, çerçeve kalınlığı t
export function archFrameGeometry(w, legH, t, depth, bevel = 0.035) {
  const R = w / 2;
  const r = R - t;
  const s = new Shape();
  s.moveTo(-R, 0);
  s.lineTo(-R, legH);
  s.absarc(0, legH, R, Math.PI, 0, true);
  s.lineTo(R, 0);
  s.lineTo(r, 0);
  s.lineTo(r, legH);
  s.absarc(0, legH, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  s.lineTo(-R, 0);
  const g = new ExtrudeGeometry(s, {
    depth, curveSegments: 72, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function archSolidGeometry(w, legH, depth, bevel = 0.03) {
  const R = w / 2;
  const s = new Shape();
  s.moveTo(-R, 0);
  s.lineTo(-R, legH);
  s.absarc(0, legH, R, Math.PI, 0, true);
  s.lineTo(R, 0);
  s.lineTo(-R, 0);
  const g = new ExtrudeGeometry(s, {
    depth, curveSegments: 72, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/* ---------- İkon dokuları (sitedeki ikonlarla aynı çizimler) ---------- */
const ICONS = {
  production: [
    { rect: [3, 7, 18, 13, 3] },
    { path: 'M8.5 7l1.4-2.5h4.2L15.5 7' },
    { circle: [12, 13.5, 3.6] },
    { dot: [17.6, 10, 0.7] },
  ],
  social: [
    { path: 'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7.5a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5v-3.5A2.5 2.5 0 0 1 4 14z' },
    { path: 'M12 13.2l-2.6-2.5a1.6 1.6 0 0 1 2.3-2.3l.3.3.3-.3a1.6 1.6 0 0 1 2.3 2.3z', fill: true },
  ],
  ads: [
    { path: 'M5 19.5v-3.5M9.67 19.5v-6.5M14.33 19.5v-9.5M19 19.5v-12.5', width: 2.3 },
    { path: 'M4.5 10.5L13 5l2 1.6 4.2-3', width: 1.6 },
  ],
  identity: [
    { path: 'M12 2.8l5.6 8.4L12 21.2l-5.6-10z' },
    { path: 'M12 2.8v6.6' },
    { circle: [12, 11.4, 1.7] },
  ],
  web: [
    { rect: [3, 4.5, 18, 15, 2.5] },
    { path: 'M3 9h18M7 13h5.5M7 16h9' },
    { dot: [6.2, 6.8, 0.6] },
    { dot: [8.4, 6.8, 0.6] },
  ],
  code: [
    { path: 'M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.6 5.5l-3.2 13' },
  ],
  instagram: [
    { rect: [3.2, 3.2, 17.6, 17.6, 5] },
    { circle: [12, 12, 4] },
    { dot: [17.2, 6.8, 0.8] },
  ],
  mail: [
    { rect: [3, 5, 18, 14, 2.5] },
    { path: 'M4 7l8 6 8-6' },
  ],
  chat: [
    { path: 'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7.5a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5v-3.5A2.5 2.5 0 0 1 4 14z' },
    { dot: [8.5, 10.3, 0.9] },
    { dot: [12, 10.3, 0.9] },
    { dot: [15.5, 10.3, 0.9] },
  ],
};

const iconCache = new Map();
export function iconTexture(name, size = 256) {
  if (iconCache.has(name)) return iconCache.get(name);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const op of ICONS[name] || []) {
    ctx.lineWidth = op.width || 1.9;
    if (op.path) {
      const p = new Path2D(op.path);
      op.fill ? ctx.fill(p) : ctx.stroke(p);
    } else if (op.rect) {
      const [x, y, w, h, r] = op.rect;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else {
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }
      ctx.stroke();
    } else if (op.circle) {
      const [x, y, r] = op.circle;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (op.dot) {
      const [x, y, r] = op.dot;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  iconCache.set(name, tex);
  return tex;
}

function radialTexture(size, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ---------- Malzemeler ---------- */
export function createMaterials() {
  return {
    cream: new MeshStandardMaterial({ color: '#E6DACA', roughness: 0.72, metalness: 0 }),
    sand: new MeshStandardMaterial({ color: '#CDB89C', roughness: 0.55, metalness: 0.05 }),
    royal: new MeshStandardMaterial({ color: PALETTE.royalLift, roughness: 0.55, emissive: '#1C2BB4', emissiveIntensity: 0.45 }),
    deep: new MeshStandardMaterial({ color: '#151D88', roughness: 0.85 }),
    floor: new MeshStandardMaterial({ color: PALETTE.floor, roughness: 0.94, metalness: 0 }),
    gold: new MeshStandardMaterial({ color: PALETTE.gold, roughness: 0.3, metalness: 0.55, emissive: '#FFC37A', emissiveIntensity: 0.7 }),
    // İnce cam: ikon net görünsün diye kırılma düşük, kenarlarda hafif renk ayrışması
    glassHigh: new MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.04, metalness: 0, transmission: 1, thickness: 0.22, ior: 1.28,
      dispersion: 0.35, attenuationColor: new Color('#C4D4FF'), attenuationDistance: 2.6, clearcoat: 1,
      clearcoatRoughness: 0.05, specularIntensity: 1, envMapIntensity: 1.35,
    }),
    glassLite: new MeshStandardMaterial({
      color: '#B7CBFF', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.38, envMapIntensity: 1.8,
      depthWrite: false,
    }),
  };
}

export function treadMaterial() {
  return new MeshStandardMaterial({ color: '#EAD9BE', roughness: 0.4, emissive: '#FFD39A', emissiveIntensity: 0.12 });
}

/* ---------- Cam küre + içinde ikon ---------- */
export function glassOrb(materials, icon, radius = 0.34) {
  const group = new Group();
  const sphere = new Mesh(new SphereGeometry(radius, 48, 32), materials.glassHigh);
  sphere.userData.isOrb = true;
  group.add(sphere);
  const iconMesh = new Mesh(
    new PlaneGeometry(radius * 1.2, radius * 1.2),
    new MeshBasicMaterial({ map: iconTexture(icon), color: '#FFF1DA', alphaTest: 0.35, side: DoubleSide, toneMapped: false }),
  );
  group.add(iconMesh);
  group.userData = { sphere, iconMesh, scaleTarget: 1, scaleNow: 1 };
  return group;
}

export function setOrbQuality(orbs, materials, glass) {
  orbs.forEach((o) => { o.userData.sphere.material = glass ? materials.glassHigh : materials.glassLite; });
}

/* ---------- Ortak set: zemin, sis, ışıklar, ışık havuzu, parçacıklar ---------- */
export function createSet(stage, { particleCount = 320, poolColor = '#5B78FF' } = {}) {
  const { scene } = stage;
  const bg = displayColor(PALETTE.royal);
  scene.background = bg;
  scene.fog = new Fog(bg, 14, 36);

  const group = new Group();
  scene.add(group);
  const materials = createMaterials();

  const floor = new Mesh(new PlaneGeometry(90, 90), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const pool = new Mesh(
    new CircleGeometry(4.2, 64),
    new MeshBasicMaterial({
      map: radialTexture(256, [[0, 'rgba(255,255,255,0.9)'], [0.45, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]),
      color: poolColor, transparent: true, opacity: 0.14, blending: AdditiveBlending, depthWrite: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.004;
  group.add(pool);

  const hemi = new HemisphereLight('#AFC0F5', '#141B7A', 0.42);
  group.add(hemi);

  const key = new DirectionalLight('#FFF0DA', 1.85);
  key.position.set(-4.5, 8.5, 6.5);
  key.target.position.set(0, 1, 0);
  key.castShadow = true;
  key.shadow.camera.left = -6.5;
  key.shadow.camera.right = 6.5;
  key.shadow.camera.top = 6.5;
  key.shadow.camera.bottom = -6.5;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 26;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 3;
  group.add(key, key.target);

  const rim = new DirectionalLight('#86A6FF', 1.0);
  rim.position.set(5.5, 3.8, -5.5);
  group.add(rim);

  const glow = new PointLight('#5D7DFF', 4, 9, 2);
  glow.position.set(0, 2.3, -2.4);
  group.add(glow);

  // Işıkta süzülen toz parçacıkları
  const max = particleCount;
  const pos = new Float32Array(max * 3);
  const speed = new Float32Array(max);
  for (let i = 0; i < max; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 13;
    pos[i * 3 + 1] = Math.random() * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 9 - 0.5;
    speed[i] = 0.06 + Math.random() * 0.16;
  }
  const pg = new BufferGeometry();
  pg.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const pm = new PointsMaterial({
    size: 0.055, map: radialTexture(64, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]),
    color: '#F4E3C6', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true,
  });
  const particles = new Points(pg, pm);
  particles.frustumCulled = false;
  group.add(particles);

  const state = { particleOpacity: 0.55, particleMix: 0 };

  function applyTier(t) {
    key.castShadow = t.shadow > 0;
    if (t.shadow > 0) {
      key.shadow.mapSize.set(t.shadow, t.shadow);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }
    pg.setDrawRange(0, Math.floor(max * t.particles));
  }
  stage.onTier(applyTier);
  applyTier(stage.tier);

  function update(dt, time) {
    const p = pg.attributes.position.array;
    for (let i = 0; i < max; i++) {
      const iy = i * 3 + 1;
      p[iy] += speed[i] * dt;
      p[i * 3] += Math.sin(time * 0.3 + i) * dt * 0.05;
      if (p[iy] > 6) p[iy] = 0;
    }
    pg.attributes.position.needsUpdate = true;
    pm.opacity = state.particleOpacity * state.particleMix;
  }

  function setFogForDistance(d) {
    scene.fog.near = d * 0.85 + 3;
    scene.fog.far = d * 1.6 + 14;
  }

  return { group, materials, floor, pool, key, rim, glow, particles, state, update, setFogForDistance };
}
