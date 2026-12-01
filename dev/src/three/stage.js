import {
  WebGLRenderer, Scene, PerspectiveCamera, Vector2, Vector3, PMREMGenerator, Timer,
  NeutralToneMapping, SRGBColorSpace, PCFShadowMap, Raycaster,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Son dokunuş: hafif vinyet + film greni (ekran uzayında, OutputPass'ten sonra)
const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.03 },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      float v = smoothstep(0.95, 0.35, length(d * vec2(1.0, 0.9)));
      c.rgb *= mix(1.0 - uVignette, 1.0, v);
      float n = hash(gl_FragCoord.xy + fract(uTime * 7.31) * 113.0) - 0.5;
      c.rgb += n * uGrain;
      gl_FragColor = c;
    }
  `,
};

// Kalite kademeleri. Telefon "mid" ile başlar: düşük çözünürlük, ışık parlaması ve cam kırılması
// yok, saniyede 30 kare. Yine de yavaşsa "low" kademesine kendiliğinden düşer.
export const TIERS = [
  { name: 'high', dpr: 2, shadow: 2048, bloom: true, glass: true, particles: 1, transmission: 1, fps: 60 },
  { name: 'mid', dpr: 1.25, shadow: 1024, bloom: false, glass: false, particles: 0.45, transmission: 0.5, fps: 30 },
  { name: 'low', dpr: 1, shadow: 0, bloom: false, glass: false, particles: 0.25, transmission: 0.5, fps: 30 },
];

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch (e) {
    return false;
  }
}

export class Stage {
  constructor({ canvas, host, tier = 0, adaptive = true, getFree = null, fov = 30 }) {
    this.canvas = canvas;
    this.host = host;
    this.getFree = getFree;
    this.tierIndex = tier;
    this.adaptive = adaptive;
    this.updaters = [];
    this.tierListeners = [];
    this.running = false;
    this.visible = true;
    this.time = 0;
    this.timeScale = 1;
    this.samples = [];
    this.stableRounds = 0;
    this.monitorFrom = Infinity;
    this.width = 1;
    this.height = 1;
    this.frameDistance = 10;
    this.subject = { center: new Vector3(0, 1, 0), radius: 3, fill: 1 };
    this.pointer = new Vector2(0, 0);
    this.pointerTarget = new Vector2(0, 0);
    this.pointerInside = false;
    this.raycaster = new Raycaster();
    this.coarse = window.matchMedia('(pointer: coarse)').matches;
    this.labels = [];
    this.labelsDirty = true;
    this._v = new Vector3();
    this.lastRender = 0;
    this.scrollIdleAt = 0;

    const renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: this.coarse ? 'default' : 'high-performance',
    });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.renderer = renderer;

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(fov, 1, 0.1, 120);

    const pmrem = new PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    pmrem.dispose();

    // Işık parlaması ve gren yalnızca güçlü cihazlarda; telefonda bellek ayrılmaz
    this.composer = null;

    this.timer = new Timer();
    this.tick = this.tick.bind(this);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);

    this.io = new IntersectionObserver((entries) => {
      this.visible = entries[0].isIntersecting;
      this.visible ? this.start() : this.stop();
    }, { rootMargin: '80px' });
    this.io.observe(host);

    this.onVisibility = () => (document.hidden ? this.stop() : this.visible && this.start());
    document.addEventListener('visibilitychange', this.onVisibility);

    this.onPointerMove = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      this.pointerTarget.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
      this.pointerNdc = { x, y };
      this.pointerInside = x >= -1 && x <= 1 && y >= -1 && y <= 1;
    };
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });

    // Telefonda kaydırma sürerken çizimi duraklat: kaydırma akıcı kalır, telefon ısınmaz
    this.onScroll = () => { this.scrollIdleAt = performance.now() + 180; };
    if (this.coarse) window.addEventListener('scroll', this.onScroll, { passive: true });

    this.applyTier(this.tierIndex, true);
    this.resize();
  }

  get tier() { return TIERS[this.tierIndex]; }

  ensureComposer() {
    if (this.composer) return;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new Vector2(256, 256), 0.38, 0.5, 0.94);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.finish = new ShaderPass(FinishShader);
    this.composer.addPass(this.finish);
  }

  invalidateLabels() { this.labelsDirty = true; }

  onFrame(fn) { this.updaters.push(fn); }
  onTier(fn) { this.tierListeners.push(fn); }

  setSubject(center, radius, fill = 1) {
    this.subject.center.copy(center);
    this.subject.radius = radius;
    this.subject.fill = fill;
    this.applyFraming();
  }

  // Projeksiyonu kaydırarak sahneyi yazının olmadığı alana ortalar.
  // Böylece 3D nesneler hangi ekran oranında olursa olsun metinle çakışmaz.
  applyFraming() {
    const W = this.width;
    const H = this.height;
    const f = (this.getFree && this.getFree(W, H)) || { x: 0, y: 0, w: W, h: H };
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    const dx = cx - W / 2;
    const dy = cy - H / 2;
    const fullW = W + 2 * Math.abs(dx);
    const fullH = H + 2 * Math.abs(dy);
    this.camera.aspect = fullW / fullH;
    this.camera.setViewOffset(fullW, fullH, Math.abs(dx) - dx, Math.abs(dy) - dy, W, H);
    this.camera.updateProjectionMatrix();
    const halfTan = Math.tan((this.camera.fov * Math.PI) / 360);
    const target = Math.max(80, Math.min(f.w, f.h)) * this.subject.fill;
    this.frameDistance = (this.subject.radius * fullH) / (halfTan * target);
    this.free = f;
  }

  resize() {
    const r = this.host.getBoundingClientRect();
    const W = Math.max(1, Math.round(r.width));
    const H = Math.max(1, Math.round(r.height));
    this.width = W;
    this.height = H;
    const dpr = Math.min(window.devicePixelRatio || 1, this.tier.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(W, H, false);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(W, H);
    }
    this.labelsDirty = true;
    this.applyFraming();
    if (this.onResize) this.onResize(W, H);
    if (!this.running) this.renderOnce();
  }

  applyTier(index, initial = false) {
    this.tierIndex = Math.max(0, Math.min(TIERS.length - 1, index));
    const t = this.tier;
    if (t.bloom) this.ensureComposer();
    this.usePost = t.bloom && !!this.composer;
    this.renderer.shadowMap.enabled = t.shadow > 0;
    this.renderer.transmissionResolutionScale = t.transmission;
    if (!initial) {
      this.resize();
      this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    }
    this.tierListeners.forEach((fn) => fn(t));
  }

  // İlk saniyeler ölçülür; kare süresi uzunsa kalite bir kademe düşer
  monitor(dt) {
    if (!this.adaptive || this.time < this.monitorFrom || this.tierIndex >= TIERS.length - 1) return;
    this.samples.push(dt);
    if (this.samples.length < 75) return;
    const sorted = this.samples.slice().sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    this.samples = [];
    if (median > 1 / 38) {
      this.applyTier(this.tierIndex + 1);
      this.stableRounds = 0;
    } else if (++this.stableRounds >= 3) {
      this.adaptive = false;
    }
  }

  startMonitoring(delay = 1.2) {
    this.monitorFrom = this.time + delay;
  }

  addLabel(el, getWorld) {
    this.labels.push({ el, getWorld, x: 0, y: 0 });
  }

  // Etiketleri 3D konumlarına taşır; ekran kenarından taşmamaları için sınırlar
  updateLabels() {
    const W = this.width;
    const H = this.height;
    const m = 8;
    // Boyutlar yalnızca gerektiğinde ölçülür; her karede ölçmek kaydırmayı yavaşlatır
    if (this.labelsDirty) {
      for (const l of this.labels) {
        l.w = l.el.offsetWidth;
        l.h = l.el.offsetHeight;
      }
      this.labelsDirty = false;
    }
    for (const l of this.labels) {
      const v = l.getWorld(this._v);
      if (!v) continue;
      v.project(this.camera);
      const behind = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * W;
      let y = (-v.y * 0.5 + 0.5) * H;
      x = Math.min(W - m - l.w / 2, Math.max(m + l.w / 2, x));
      y = Math.min(H - m - l.h / 2, Math.max(m + l.h / 2, y));
      l.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (l.behind !== behind) {
        l.behind = behind;
        l.el.classList.toggle('is-behind', behind);
      }
    }
  }

  // Ekran koordinatındaki imlecin altındaki nesneyi bulur (masaüstü hover için)
  pick(objects) {
    if (!this.pointerNdc || !this.pointerInside) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = this.raycaster.intersectObjects(objects, false)[0];
    return hit ? hit.object : null;
  }

  start() {
    if (this.running || !this.visible || document.hidden) return;
    this.running = true;
    this.timer.update();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  tick(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const t = performance.now();
    if (this.coarse && t < this.scrollIdleAt) {
      this.timer.update(now);
      return;
    }
    // Kare sınırı (telefonda 30)
    if (t - this.lastRender < 1000 / this.tier.fps - 4) return;
    this.lastRender = t;
    this.timer.update(now);
    const raw = this.timer.getDelta();
    const dt = Math.max(0, Math.min(raw, 0.05)) * this.timeScale;
    this.time += dt;
    this.pointer.lerp(this.pointerTarget, 1 - Math.pow(0.0015, dt));
    for (const fn of this.updaters) fn(dt, this.time);
    this.render();
    this.updateLabels();
    this.monitor(raw * (this.tier.fps / 60));
  }

  render() {
    if (this.usePost) {
      this.finish.uniforms.uTime.value = this.time;
      this.composer.render();
      return;
    }
    this.renderer.render(this.scene, this.camera);
  }

  renderOnce() {
    for (const fn of this.updaters) fn(0, this.time);
    this.render();
    this.updateLabels();
  }

  dispose() {
    this.stop();
    this.ro.disconnect();
    this.io.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('scroll', this.onScroll);
    this.renderer.dispose();
  }
}
