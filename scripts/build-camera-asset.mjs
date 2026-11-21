import fs from 'fs';

const OBJ_PATH = 'c:/Users/bahad/Proje/Pey-Sel/Kamera/camera.obj';
const TEX_PATH = 'c:/Users/bahad/Proje/Pey-Sel/Kamera/extracted/textures.json';
const RUNTIME_PATH = 'c:/Users/bahad/Proje/Pey-Sel/resilient-kepler/scripts/camera-rig-runtime.js';
const OUT_PATH = 'c:/Users/bahad/Proje/Pey-Sel/resilient-kepler/assets/js/camera-model-data.js';

const LENS_AXIS_OBJ = [0.513604, 0.17665];
const X_SHIFT = 0.25;
const Y_SHIFT = 0.10;
const Z_SHIFT = 0.65;

function toLocal(p) {
  return [p[2] - X_SHIFT, p[1] - Y_SHIFT, -p[0] - Z_SHIFT];
}
function toLocalNorm(n) {
  return [n[2], n[1], -n[0]];
}

const LENS_LOCAL = [LENS_AXIS_OBJ[0] - X_SHIFT, LENS_AXIS_OBJ[1] - Y_SHIFT, 0];

console.log('Reading OBJ & textures...');
const lines = fs.readFileSync(OBJ_PATH, 'utf8').split(/\r?\n/);
const textures = JSON.parse(fs.readFileSync(TEX_PATH, 'utf8'));

const V = [];
const VT = [];
const VN = [];
const F = [];

for (const l of lines) {
  if (l.startsWith('v ')) {
    const p = l.trim().split(/\s+/);
    V.push([+p[1], +p[2], +p[3]]);
  } else if (l.startsWith('vt ')) {
    const p = l.trim().split(/\s+/);
    VT.push([+p[1], +p[2]]);
  } else if (l.startsWith('vn ')) {
    const p = l.trim().split(/\s+/);
    VN.push([+p[1], +p[2], +p[3]]);
  } else if (l.startsWith('f ')) {
    const parts = l.trim().split(/\s+/).slice(1);
    F.push(parts.map((s) => s.split('/').map((n) => (n ? parseInt(n, 10) - 1 : -1))));
  }
}

// Connected components
const adj = Array.from({ length: V.length }, () => []);
for (const pts of F) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i][0];
    const b = pts[(i + 1) % pts.length][0];
    adj[a].push(b);
    adj[b].push(a);
  }
}

const compOfV = new Int32Array(V.length).fill(-1);
const comps = [];
for (let i = 0; i < V.length; i++) {
  if (compOfV[i] !== -1) continue;
  const q = [i];
  const cid = comps.length;
  compOfV[i] = cid;
  const min = [1e9, 1e9, 1e9];
  const max = [-1e9, -1e9, -1e9];
  for (let qi = 0; qi < q.length; qi++) {
    const u = q[qi];
    const p = V[u];
    for (let k = 0; k < 3; k++) {
      if (p[k] < min[k]) min[k] = p[k];
      if (p[k] > max[k]) max[k] = p[k];
    }
    for (const w of adj[u]) {
      if (compOfV[w] === -1) {
        compOfV[w] = cid;
        q.push(w);
      }
    }
  }
  comps.push({
    id: cid,
    verts: q.length,
    min,
    max,
    center: min.map((m, k) => (m + max[k]) / 2)
  });
}

// Classify components
let lensBarrelCompId = -1;
let lensGlassCompId = -1;
const dialComps = new Map();

for (const c of comps) {
  if (c.min[0] < -2.5 && c.verts > 10000) {
    lensBarrelCompId = c.id;
  } else if (c.min[0] < -2.0 && c.verts < 1000) {
    lensGlassCompId = c.id;
  } else if (c.max[1] > 0.99 && c.max[2] < -0.5 && c.verts <= 700) {
    // Rotating top dials
    const pivot = toLocal(c.center);
    dialComps.set(c.id, pivot);
  }
}

console.log({
  lensBarrelCompId,
  lensGlassCompId,
  dialCount: dialComps.size
});

// Newell normal helper
function computeNewell(pts3) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts3.length; i++) {
    const a = pts3[i];
    const b = pts3[(i + 1) % pts3.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function norm3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

// 2D ear clipping for arbitrary n-gons
function triangulateFace(ptsIdx) {
  const n = ptsIdx.length;
  if (n === 3) return [[0, 1, 2]];
  if (n === 4) {
    // Pick diagonal preserving convexity
    return [[0, 1, 2], [0, 2, 3]];
  }
  const pts3 = ptsIdx.map((idx) => V[idx]);
  const N = computeNewell(pts3);
  const up = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const U = norm3(cross(up, N));
  const W = norm3(cross(N, U));
  const p0 = pts3[0];
  const poly = pts3.map((p) => {
    const d = sub(p, p0);
    return [d[0] * U[0] + d[1] * U[1] + d[2] * U[2], d[0] * W[0] + d[1] * W[1] + d[2] * W[2]];
  });

  // Ensure positive signed area (CCW)
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const order = Array.from({ length: n }, (_, i) => i);
  if (area2 < 0) order.reverse();

  const areaTri = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const ptInTri = (p, a, b, c) => {
    const d1 = areaTri(a, b, p);
    const d2 = areaTri(b, c, p);
    const d3 = areaTri(c, a, p);
    return d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9;
  };

  const tris = [];
  const list = [...order];
  let guard = list.length * list.length + 10;
  while (list.length > 3 && guard-- > 0) {
    let clipped = false;
    const m = list.length;
    for (let i = 0; i < m; i++) {
      const ia = list[(i - 1 + m) % m];
      const ib = list[i];
      const ic = list[(i + 1) % m];
      if (areaTri(poly[ia], poly[ib], poly[ic]) <= 1e-10) continue;
      let contains = false;
      for (let j = 0; j < m; j++) {
        const ij = list[j];
        if (ij === ia || ij === ib || ij === ic) continue;
        if (ptInTri(poly[ij], poly[ia], poly[ib], poly[ic])) {
          contains = true;
          break;
        }
      }
      if (!contains) {
        tris.push(area2 < 0 ? [ic, ib, ia] : [ia, ib, ic]);
        list.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (list.length === 3) {
    tris.push(area2 < 0 ? [list[2], list[1], list[0]] : [list[0], list[1], list[2]]);
  } else if (list.length > 3) {
    for (let i = 1; i < list.length - 1; i++) {
      tris.push(area2 < 0 ? [list[i + 1], list[i], list[0]] : [list[0], list[i], list[i + 1]]);
    }
  }
  return tris;
}

class MeshBucket {
  constructor(pivot = [0, 0, 0]) {
    this.pivot = pivot;
    this.map = new Map();
    this.pos = [];
    this.norm = [];
    this.uv = [];
    this.idx = [];
  }
  addFace(pts) {
    const facePosIdx = pts.map((p) => p[0]);
    let fallbackN = null;
    const getVert = (tuple) => {
      const [vi, ti, ni] = tuple;
      const key = `${vi}/${ti}/${ni}`;
      const existing = this.map.get(key);
      if (existing !== undefined) return existing;

      const lp = toLocal(V[vi]);
      const px = lp[0] - this.pivot[0];
      const py = lp[1] - this.pivot[1];
      const pz = lp[2] - this.pivot[2];

      let ln;
      if (ni >= 0 && VN[ni]) {
        ln = toLocalNorm(VN[ni]);
      } else {
        if (!fallbackN) fallbackN = toLocalNorm(computeNewell(facePosIdx.map((idx) => V[idx])));
        ln = fallbackN;
      }
      const nLen = Math.hypot(ln[0], ln[1], ln[2]) || 1;

      const uvPair = ti >= 0 && VT[ti] ? VT[ti] : [0.5, 0.5];

      const outIdx = this.pos.length / 3;
      this.map.set(key, outIdx);
      this.pos.push(px, py, pz);
      this.norm.push(ln[0] / nLen, ln[1] / nLen, ln[2] / nLen);
      this.uv.push(uvPair[0], uvPair[1]);
      return outIdx;
    };

    const tris = triangulateFace(facePosIdx);
    for (const tri of tris) {
      this.idx.push(getVert(pts[tri[0]]), getVert(pts[tri[1]]), getVert(pts[tri[2]]));
    }
  }
  encode() {
    const vCount = this.pos.length / 3;
    if (vCount >= 65535) throw new Error(`Bucket vertex overflow: ${vCount}`);
    const min = [1e9, 1e9, 1e9];
    const max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < this.pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (this.pos[i + k] < min[k]) min[k] = this.pos[i + k];
        if (this.pos[i + k] > max[k]) max[k] = this.pos[i + k];
      }
    }
    const span = max.map((m, k) => m - min[k] || 1);
    const posI16 = new Int16Array(this.pos.length);
    for (let i = 0; i < this.pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const t = (this.pos[i + k] - min[k]) / span[k];
        posI16[i + k] = Math.max(-32767, Math.min(32767, Math.round(t * 65534 - 32767)));
      }
    }
    const normI8 = new Int8Array(this.norm.length);
    for (let i = 0; i < this.norm.length; i++) {
      normI8[i] = Math.max(-127, Math.min(127, Math.round(this.norm[i] * 127)));
    }
    const uvU16 = new Uint16Array(this.uv.length);
    for (let i = 0; i < this.uv.length; i++) {
      uvU16[i] = Math.max(0, Math.min(65535, Math.round(this.uv[i] * 65535)));
    }
    const idxU16 = new Uint16Array(this.idx);

    const toB64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
    return {
      verts: vCount,
      tris: this.idx.length / 3,
      min: min.map((n) => +n.toFixed(6)),
      max: max.map((n) => +n.toFixed(6)),
      pivot: this.pivot.map((n) => +n.toFixed(6)),
      p: toB64(posI16),
      n: toB64(normI8),
      u: toB64(uvU16),
      i: toB64(idxU16)
    };
  }
}

const buckets = {
  body: new MeshBucket([0, 0, 0]),
  lensMount: new MeshBucket(LENS_LOCAL),
  lensZoomRing: new MeshBucket(LENS_LOCAL),
  lensFocusRing: new MeshBucket(LENS_LOCAL),
  lensFrontHood: new MeshBucket(LENS_LOCAL),
  lensGlass: new MeshBucket(LENS_LOCAL)
};
const dialBuckets = new Map();
for (const [cid, pivot] of dialComps.entries()) {
  dialBuckets.set(cid, new MeshBucket(pivot));
}

for (const pts of F) {
  const cid = compOfV[pts[0][0]];
  if (cid === lensBarrelCompId) {
    let sumX = 0;
    for (const p of pts) sumX += V[p[0]][0];
    const cx = sumX / pts.length;
    if (cx > -1.08) buckets.lensMount.addFace(pts);
    else if (cx > -1.52) buckets.lensZoomRing.addFace(pts);
    else if (cx > -1.98) buckets.lensFocusRing.addFace(pts);
    else buckets.lensFrontHood.addFace(pts);
  } else if (cid === lensGlassCompId) {
    buckets.lensGlass.addFace(pts);
  } else if (dialBuckets.has(cid)) {
    dialBuckets.get(cid).addFace(pts);
  } else {
    buckets.body.addFace(pts);
  }
}

const submeshes = {};
for (const [name, b] of Object.entries(buckets)) {
  submeshes[name] = b.encode();
  console.log(`Submesh ${name}: ${submeshes[name].verts} verts, ${submeshes[name].tris} tris`);
}
submeshes.dials = [...dialBuckets.values()].map((b) => b.encode());
console.log(`Submesh dials: ${submeshes.dials.length} dials`);

const assetObj = {
  meta: {
    lensAxis: LENS_LOCAL,
    hotShoeCenter: [LENS_LOCAL[0], 0.935, -0.30]
  },
  submeshes,
  textures
};

const runtimeSrc = fs.readFileSync(RUNTIME_PATH, 'utf8');
const output = `/* Generated from Kamera/camera.obj & Kamera/camera.rar PBR textures */\nwindow.PEY_CAMERA_ASSET = ${JSON.stringify(assetObj)};\n${runtimeSrc}\n`;
fs.writeFileSync(OUT_PATH, output);
const sizeMB = (fs.statSync(OUT_PATH).size / (1024 * 1024)).toFixed(2);
console.log(`Wrote ${OUT_PATH} (${sizeMB} MB)`);
