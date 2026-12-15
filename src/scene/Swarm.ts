import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, PerspectiveCamera, Plane, Points, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer } from "three";
import { architecture, atom, chip, cloudInfra, databaseQuery, FIT_H, FIT_W, geometry, globe, monogram, padlock, terminal, type Form } from "./forms";
import { isCompactLayout } from "./layout";
import type { FocusArea, HeroScene, SceneInfo, SceneOptions } from "./types";

/**
 * The hero scene: a swarm of particles that keeps rebuilding itself into pieces of technology and of my
 * own work. Each particle carries two targets (the form it is in, the form it is going to); when a morph
 * completes, the finished slot is refilled with the next form, so any number of forms costs the same.
 * One draw call. The cursor tears through the swarm, a click (and every finished form) sends a shockwave,
 * and scrolling blows it apart.
 */

const BG = new Color("#0a0e1a");

interface FormDef {
  name: string;
  build: (n: number) => Form;
  /** Round forms turn slowly on their own; flat ones keep facing the viewer. */
  spin?: boolean;
}

const FORMS: FormDef[] = [
  { name: "network.globe", build: globe, spin: true },
  { name: "silicon.die", build: chip },
  { name: "system.architecture", build: architecture },
  { name: "source.code", build: terminal },
  { name: "database.query", build: databaseQuery },
  { name: "ui.react", build: atom, spin: true },
  { name: "cloud.infrastructure", build: cloudInfra },
  { name: "security.rls", build: padlock },
  { name: "abstract.geometry", build: geometry, spin: true },
  { name: "sm.monogram", build: monogram },
];
/**
 * Quality steps, tried in order when frames run slow. Every form is shuffled, so drawing only the first
 * part of the particles still shows the whole shape, just more sparsely.
 */
const QUALITY = [
  { count: 1, dpr: Infinity },
  { count: 1, dpr: 1 },
  { count: 0.65, dpr: 1 },
  { count: 0.45, dpr: 1 },
  { count: 0.3, dpr: 1 },
];
/** Share of the particles that make up the ambient field across the hero instead of the shape. */
const AMBIENT = 0.16;
/** Never thin the swarm below this many particles: past that the shapes stop reading as shapes. */
const MIN_COUNT = 24_000;
/** Median frame time (ms) above which the next step down is taken. */
const SLOW_MS = 25;
const HOLD = 4.2;
const MORPH = 2.4;

const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 1500 });
  else window.setTimeout(fn, 60);
};

const vertex = /* glsl */ `
  attribute vec3 aA;
  attribute vec3 aB;
  attribute vec2 aG;
  attribute vec4 aRand;
  attribute vec3 aScatter;
  attribute float aAmb;
  uniform vec3 uAmbCenter;
  uniform vec3 uAmbHalf;
  uniform float uTime;
  uniform float uMorph;
  uniform float uIntro;
  uniform float uFlat;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uPointerStrength;
  uniform float uShockTime;
  uniform float uFromSlot;
  uniform float uDim;
  uniform float uBoost;
  uniform float uSpinFrom;
  uniform float uSpinTo;
  uniform vec3 uPointer;
  uniform vec3 uShockPos;
  varying vec3 vColor;
  varying float vAlpha;

  vec3 flow(vec3 p, float t) {
    return vec3(
      sin(p.y * 0.62 + t) + sin(p.z * 0.91 - t * 0.7),
      sin(p.z * 0.73 + t * 0.8) + sin(p.x * 0.52 + t * 0.6),
      sin(p.x * 0.84 - t * 0.9) + sin(p.y * 0.41 + t * 0.5)
    );
  }

  // Glow of 4 and up marks a point on a data path (see FLOW in forms.ts): its fraction is the
  // point's place along the path, and bright pulses with fading tails travel along it.
  float lit(float g) {
    if (g < 3.5) return g;
    float f = fract(g - 4.0 - uTime * 0.42);
    return 0.25 + 2.1 * pow(f, 16.0);
  }

  void main() {
    bool aFirst = uFromSlot < 0.5;
    vec3 a = aFirst ? aA : aB;
    vec3 b = aFirst ? aB : aA;
    float ga = lit(aFirst ? aG.x : aG.y);
    float gb = lit(aFirst ? aG.y : aG.x);

    float spin = uTime * 0.22;
    mat2 rot = mat2(cos(spin), -sin(spin), sin(spin), cos(spin));
    if (uSpinFrom > 0.5 && aAmb < 0.5) a.xz = rot * a.xz;
    if (uSpinTo > 0.5 && aAmb < 0.5) b.xz = rot * b.xz;
    // The ambient field is stored as a -1..1 box and stretched over the whole hero.
    if (aAmb > 0.5) {
      a = uAmbCenter + a * uAmbHalf;
      b = uAmbCenter + b * uAmbHalf;
    }

    // Staggered morph: each particle leaves and arrives at its own moment.
    float m = clamp((uMorph * 1.7 - aRand.x * 0.7), 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 pos = mix(a, b, m);
    float glow = mix(ga, gb, m);
    // Data paths are drawn dense, so they rest dim and let the pulses carry the light.
    float isFlow = mix(step(3.5, aFirst ? aG.x : aG.y), step(3.5, aFirst ? aG.y : aG.x), m);

    // In transit the swarm boils through a flow field and spirals.
    float transit = sin(m * 3.14159);
    pos += flow(pos * 0.45 + aRand.y * 4.0, uTime * 1.3) * transit * (1.2 + aRand.y * 2.6);
    float ang = transit * (aRand.z - 0.5) * 2.2;
    pos.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * pos.xz;
    // At rest it still breathes.
    pos += flow(pos * 0.35 + aRand.x * 9.0, uTime * 0.45) * mix(0.06, 0.9, aAmb);

    // Cursor: tear a hole through the swarm.
    vec3 d = pos - uPointer;
    float dist = length(d);
    float push = exp(-dist * dist / 9.0) * uPointerStrength;
    pos += (d / max(dist, 0.001)) * push * 3.4;
    glow += push * 0.7;

    // Shockwave from a click, or from a form landing.
    float age = uTime - uShockTime;
    if (age > 0.0 && age < 2.2) {
      vec3 s = pos - uShockPos;
      float sd = length(s);
      float ring = exp(-pow((sd - age * 13.0) * 0.55, 2.0)) * (1.0 - age / 2.2);
      pos += (s / max(sd, 0.001)) * ring * 1.6;
      // The wave lights the form itself, not the loose dust around it.
      glow += ring * 2.4 * smoothstep(0.04, 0.3, glow);
    }

    // Scroll: blow it apart into a starfield.
    pos *= 1.0 + uFlat * (1.4 + aRand.z * 3.5);

    // Intro: stream in from deep space.
    float k = clamp((uIntro * 1.6 - aRand.w * 0.6), 0.0, 1.0);
    k = 1.0 - pow(1.0 - k, 3.0);
    pos = mix(aScatter, pos, k);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float spark = step(0.985, aRand.w);
    vec3 deep = vec3(0.13, 0.25, 0.78);
    vec3 ice = vec3(0.55, 0.7, 1.0);
    vec3 hot = vec3(0.95, 0.93, 0.89);
    vec3 col = mix(deep, ice, clamp(glow, 0.0, 1.0));
    col = mix(col, hot, clamp(glow - 1.0, 0.0, 1.0) * 0.8 + spark * 0.7);
    vColor = col;
    vAlpha = (0.22 + glow * 0.5 + spark * 0.6 + transit * 0.12) * mix(1.0, 0.35, uFlat) * (0.2 + 0.8 * k) * mix(1.0, 0.5, isFlow) * uDim * uBoost;
    // Ambient particles twinkle and stay small and faint, so they sit behind the headline without competing with it.
    vAlpha *= mix(1.0, (0.5 + 0.5 * sin(uTime * 1.4 + aRand.x * 60.0)) * 1.15, aAmb);
    gl_PointSize = (1.1 + glow * 1.1 + spark * 1.6) * uPixelRatio * (uScale / -mv.z) * uBoost * mix(1.0, 0.8 + aRand.z * 0.7, aAmb);
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha * 1.6);
  }
`;

export class Swarm implements HeroScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(35, 1, 0.5, 300);
  private material: ShaderMaterial;
  private points: Points;
  private slotA: BufferAttribute;
  private slotB: BufferAttribute;
  private glow: BufferAttribute;
  private cache = new Map<number, Form>();
  private n: number;
  private raycaster = new Raycaster();
  private plane = new Plane(new Vector3(0, 0, 1), 0);
  private ndc = new Vector2(0, 0);
  private ndcSmooth = new Vector2(0, 0);
  private hit = new Vector3();
  private pointerLocal = new Vector3(999, 999, 999);
  private pointerActive = 0;
  private lastPointerMove = -1e9;
  private flat = 0;
  private flatTarget = 0;
  private intro = 0;
  private time = 0;
  /** Index into FORMS of the form currently held. */
  private formIndex = 0;
  /** Which buffer slot holds the current form (0 = A, 1 = B); the other holds the next. */
  private fromSlot = 0;
  private formClock = 0;
  private announced = false;
  private preparing = false;
  private raf = 0;
  private last = 0;
  private running = false;
  private visible = true;
  private frameSamples: number[] = [];
  private warmup = 0;
  /** Which particles belong to the ambient field, and where they sit (a box of -1..1, mapped onto the hero). */
  private ambMask: Uint8Array;
  private ambPos: Float32Array;
  private core: number;
  private box: HTMLElement | null;
  private quality = 0;
  private baseDpr: number;
  private dprCap: number;
  private width = 1;
  private height = 1;
  private compact = false;
  private focus: FocusArea | null = null;
  /** Where the form sits and how big it is, worked out from the free part of the hero. */
  private place = { x: 9.2, y: 0.6, s: 0.74 };
  private reducedMotion: boolean;
  private disposed = false;
  private onContextLost?: () => void;
  private onStatus?: (status: string) => void;
  private onInfo?: (info: SceneInfo) => void;

  constructor(opts: SceneOptions) {
    this.reducedMotion = opts.reducedMotion;
    this.onContextLost = opts.onContextLost;
    this.onStatus = opts.onStatus;
    this.dprCap = opts.tier === "high" ? 1.75 : 1.5;
    this.baseDpr = this.dprCap;
    this.onInfo = opts.onReady;

    this.renderer = new WebGLRenderer({ canvas: opts.canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
    this.renderer.setClearColor(BG, 1);
    opts.canvas.addEventListener("webglcontextlost", this.handleContextLost, false);

    const n = opts.tier === "high" ? 120_000 : 42_000;
    this.n = n;
    this.box = opts.canvas.parentElement;
    const ambient = Math.floor(n * AMBIENT);
    this.core = n - ambient;
    // Scatter the ambient particles evenly through the list, so thinning for speed thins both parts alike.
    this.ambMask = new Uint8Array(n);
    for (let placed = 0; placed < ambient; ) {
      const i = Math.floor(Math.random() * n);
      if (!this.ambMask[i]) {
        this.ambMask[i] = 1;
        placed++;
      }
    }
    this.ambPos = new Float32Array(ambient * 3);
    for (let k = 0; k < ambient; k++) {
      // A touch denser toward the right, where the shape is, but spread across the whole hero.
      this.ambPos[k * 3] = 2 * (1 - Math.pow(Math.random(), 1.2)) - 1;
      this.ambPos[k * 3 + 1] = Math.random() * 2 - 1;
      this.ambPos[k * 3 + 2] = Math.random() * 2 - 1;
    }
    const first = this.form(0);
    const second = this.form(1);
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(first.pos.slice(), 3));
    this.slotA = new BufferAttribute(first.pos.slice(), 3).setUsage(DynamicDrawUsage);
    this.slotB = new BufferAttribute(second.pos.slice(), 3).setUsage(DynamicDrawUsage);
    const glow = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      glow[i * 2] = first.glow[i]!;
      glow[i * 2 + 1] = second.glow[i]!;
    }
    this.glow = new BufferAttribute(glow, 2).setUsage(DynamicDrawUsage);
    geo.setAttribute("aA", this.slotA);
    geo.setAttribute("aB", this.slotB);
    geo.setAttribute("aG", this.glow);
    const rnd = new Float32Array(n * 4);
    const scatter = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 4; c++) rnd[i * 4 + c] = Math.random();
      const r = 40 + Math.random() * 80;
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(Math.random() * 2 - 1);
      scatter[i * 3] = Math.sin(p) * Math.cos(t) * r;
      scatter[i * 3 + 1] = Math.cos(p) * r;
      scatter[i * 3 + 2] = Math.sin(p) * Math.sin(t) * r - 40;
    }
    geo.setAttribute("aRand", new BufferAttribute(rnd, 4));
    geo.setAttribute("aAmb", new BufferAttribute(Float32Array.from(this.ambMask), 1));
    geo.setAttribute("aScatter", new BufferAttribute(scatter, 3));

    this.material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uIntro: { value: this.reducedMotion ? 1 : 0 },
        uFlat: { value: 0 },
        uPixelRatio: { value: 1 },
        uScale: { value: 60 },
        uDim: { value: 1 },
        uBoost: { value: 1 },
        uAmbCenter: { value: new Vector3() },
        uAmbHalf: { value: new Vector3(30, 20, 14) },
        uPointerStrength: { value: 0 },
        uShockTime: { value: -100 },
        uFromSlot: { value: 0 },
        uSpinFrom: { value: FORMS[0]!.spin ? 1 : 0 },
        uSpinTo: { value: FORMS[1]!.spin ? 1 : 0 },
        uPointer: { value: new Vector3(999, 999, 999) },
        uShockPos: { value: new Vector3() },
      },
    });
    this.points = new Points(geo, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.camera.position.set(0, 0, 34);

    if (this.reducedMotion) this.intro = 1;
    const info: SceneInfo = { count: n, unit: "particles", drawCalls: 1 };
    opts.onReady?.(info);
    this.onStatus?.(FORMS[0]!.name);
  }

  resize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.compact = isCompactLayout(this.width, this.height);
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.material.uniforms.uPixelRatio!.value = dpr;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.layout();
    if (!this.running) this.renderOnce();
  }

  setFocus(area: FocusArea) {
    this.focus = area;
    this.layout();
    if (!this.running) this.renderOnce();
  }

  /** Fit the form into the free area: centred in it, as large as fits with room to sway and spin. */
  private layout() {
    const W = this.width;
    const H = this.height;
    const a = this.focus ?? (this.compact ? { left: W * 0.05, right: W * 0.95, top: H * 0.12, bottom: H * 0.45 } : { left: W * 0.6, right: W * 0.95, top: H * 0.15, bottom: H * 0.8 });
    // World units per CSS pixel on the plane the form lives in.
    const wpp = (2 * this.camera.position.z * Math.tan((this.camera.fov * Math.PI) / 360)) / H;
    // Never wider than ~560px on screen: past that the particles thin out and the shape loses its weight.
    const s = Math.min(((a.right - a.left) * wpp) / FIT_W, ((a.bottom - a.top) * wpp) / FIT_H, (560 * wpp) / FIT_W / 0.8) * 0.8;
    this.place = {
      x: ((a.left + a.right) / 2 - W / 2) * wpp,
      y: -((a.top + a.bottom) / 2 - H / 2) * wpp,
      s: Math.max(0.2, Math.min(s, 1.1)),
    };
    // Stretch the ambient field over the whole hero, whatever the shape's own size and place.
    const half = this.material.uniforms.uAmbHalf!.value as Vector3;
    half.set(((W * wpp) / 2 / this.place.s) * 1.3, ((H * wpp) / 2 / this.place.s) * 1.25, 14 / this.place.s);
    (this.material.uniforms.uAmbCenter!.value as Vector3).set(-this.place.x / this.place.s, -this.place.y / this.place.s, 0);
    // A soft glow behind the shape, drawn by the page's own stylesheet.
    if (this.box) {
      this.box.style.setProperty("--fx", `${W / 2 + this.place.x / wpp}px`);
      this.box.style.setProperty("--fy", `${H / 2 - this.place.y / wpp}px`);
      this.box.style.setProperty("--fr", `${(FIT_W * this.place.s * 0.95) / wpp}px`);
    }
    // Point size follows the form's size on screen; phones get a touch less so dense forms don't blow out.
    this.material.uniforms.uDim!.value = a.behind ? 0.4 : 1;
    this.material.uniforms.uScale!.value = 0.0931 * this.place.s * H * (this.compact ? 0.7 : 1);
  }

  setFlat(value: number) {
    this.flatTarget = Math.min(1, Math.max(0, value));
    if (this.reducedMotion) {
      this.flat = this.flatTarget;
      this.renderOnce();
    }
  }

  setPointer(clientX: number, clientY: number, rect: DOMRect) {
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.lastPointerMove = performance.now();
  }

  burst(clientX: number, clientY: number, rect: DOMRect) {
    if (this.reducedMotion) return;
    this.setPointer(clientX, clientY, rect);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.hit)) this.shock(this.points.worldToLocal(this.hit.clone()));
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (visible) this.start();
    else this.stop();
  }

  start() {
    if (this.running || this.disposed || !this.visible) return;
    if (this.reducedMotion) {
      this.renderOnce();
      return;
    }
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
    this.points.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.cache.clear();
  }

  /** Drops the ambient particles into their fixed places among the shape's particles. */
  private compose(core: Form): Form {
    const n = this.n;
    const pos = new Float32Array(n * 3);
    const glow = new Float32Array(n);
    let c = 0;
    let a = 0;
    for (let i = 0; i < n; i++) {
      if (this.ambMask[i]) {
        pos[i * 3] = this.ambPos[a * 3]!;
        pos[i * 3 + 1] = this.ambPos[a * 3 + 1]!;
        pos[i * 3 + 2] = this.ambPos[a * 3 + 2]!;
        glow[i] = 0.1;
        a++;
      } else {
        pos[i * 3] = core.pos[c * 3]!;
        pos[i * 3 + 1] = core.pos[c * 3 + 1]!;
        pos[i * 3 + 2] = core.pos[c * 3 + 2]!;
        glow[i] = core.glow[c]!;
        c++;
      }
    }
    return { pos, glow };
  }

  private form(index: number) {
    const i = ((index % FORMS.length) + FORMS.length) % FORMS.length;
    let f = this.cache.get(i);
    if (!f) {
      f = this.compose(FORMS[i]!.build(this.core));
      this.cache.set(i, f);
    }
    return f;
  }

  /** Build the form after next while the swarm is holding still, so the swap never stalls a frame. */
  private prepareAhead() {
    const ahead = (this.formIndex + 2) % FORMS.length;
    if (this.preparing || this.cache.has(ahead)) return;
    this.preparing = true;
    idle(() => {
      if (!this.disposed) this.form(ahead);
      this.preparing = false;
    });
  }

  /** The morph has finished: the "to" slot is now current; refill the old slot with the next form. */
  private advance() {
    this.formIndex = (this.formIndex + 1) % FORMS.length;
    this.fromSlot = 1 - this.fromSlot;
    const next = this.form(this.formIndex + 1);
    const free = this.fromSlot === 0 ? this.slotB : this.slotA;
    (free.array as Float32Array).set(next.pos);
    free.needsUpdate = true;
    const g = this.glow.array as Float32Array;
    const offset = this.fromSlot === 0 ? 1 : 0;
    for (let i = 0; i < this.n; i++) g[i * 2 + offset] = next.glow[i]!;
    this.glow.needsUpdate = true;
    const u = this.material.uniforms;
    u.uFromSlot!.value = this.fromSlot;
    u.uSpinFrom!.value = FORMS[this.formIndex]!.spin ? 1 : 0;
    u.uSpinTo!.value = FORMS[(this.formIndex + 1) % FORMS.length]!.spin ? 1 : 0;
  }

  private shock(at: Vector3) {
    this.material.uniforms.uShockPos!.value.copy(at);
    this.material.uniforms.uShockTime!.value = this.time;
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.stop();
    this.onContextLost?.();
  };

  private tick = (now: number) => {
    if (!this.running) return;
    const frameMs = now - this.last;
    const dt = Math.min(0.05, frameMs / 1000);
    this.last = now;
    this.time += dt;
    this.update(dt, now);
    this.renderer.render(this.scene, this.camera);
    this.adapt(frameMs);
    this.raf = requestAnimationFrame(this.tick);
  };

  private renderOnce() {
    if (this.disposed) return;
    this.update(0, performance.now());
    this.renderer.render(this.scene, this.camera);
  }

  /** Watches real frame times and steps quality down on devices that can't keep up. It never steps back up, so it can't flicker. */
  private adapt(frameMs: number) {
    if (this.quality >= QUALITY.length - 1) return;
    // Judge only the settled page: not the intro, and not the first moments after the tab wakes.
    if (this.intro < 1 && !this.reducedMotion) return;
    if (this.warmup++ < 45) return;
    this.frameSamples.push(frameMs);
    if (this.frameSamples.length < 60) return;
    const median = this.frameSamples.sort((x, y) => x - y)[30] ?? 0;
    this.frameSamples.length = 0;
    if (median > SLOW_MS) this.setQuality(this.quality + 1);
  }

  private setQuality(from: number) {
    // The share of particles a step really draws, once the floor is applied.
    const share = (step: { count: number }) => Math.max(step.count, Math.min(1, MIN_COUNT / this.n));
    // Take the next step that actually changes something: on a 1x screen, "pixel ratio 1" changes nothing,
    // and a phone is already near the floor.
    let level = from;
    let step = QUALITY[level]!;
    const effectiveDpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    while (level < QUALITY.length - 1 && share(step) === share(QUALITY[this.quality]!) && effectiveDpr <= step.dpr) step = QUALITY[++level]!;
    this.quality = level;
    this.warmup = 0;
    this.dprCap = Math.min(this.baseDpr, step.dpr);
    const f = share(step);
    const count = Math.floor(this.n * f);
    this.points.geometry.setDrawRange(0, count);
    // Fewer particles: make each a touch bigger and brighter so the shape keeps its weight.
    this.material.uniforms.uBoost!.value = Math.pow(1 / f, 0.2);
    this.resize(this.width, this.height);
    this.onInfo?.({ count, unit: "particles", drawCalls: 1 });
  }

  private update(dt: number, now: number) {
    const u = this.material.uniforms;
    if (!this.reducedMotion) {
      this.intro = Math.min(1, this.intro + dt / 3);
      this.flat = damp(this.flat, this.flatTarget, 6, dt);
    }
    const eased = this.flat * this.flat * (3 - 2 * this.flat);

    // Form cycle: hold, then morph into the next one. Waits for the intro to finish.
    let morph = 0;
    if (!this.reducedMotion && this.intro >= 1) {
      this.formClock += dt;
      if (this.formClock > 0.5) this.prepareAhead();
      if (this.formClock > HOLD) {
        morph = Math.min(1, (this.formClock - HOLD) / MORPH);
        if (morph >= 1) {
          this.advance();
          this.formClock = 0;
          morph = 0;
          this.announced = false;
          // Each form lands with a shockwave from its centre.
          this.shock(new Vector3(0, 0, 0));
        } else if (morph > 0.05 && !this.announced) {
          this.onStatus?.(FORMS[(this.formIndex + 1) % FORMS.length]!.name);
          this.announced = true;
        }
      }
    }
    u.uMorph!.value = morph;

    // Placement: to the right of the copy on desktop, above it on phones.
    this.ndcSmooth.x = damp(this.ndcSmooth.x, this.ndc.x, 3, dt);
    this.ndcSmooth.y = damp(this.ndcSmooth.y, this.ndc.y, 3, dt);
    // The shape floats and leans toward the cursor instead of sitting still.
    const drift = this.reducedMotion ? 0 : this.compact ? 0.5 : 1;
    this.points.position.set(
      this.place.x + Math.sin(this.time * 0.21) * 0.9 * drift - this.ndcSmooth.x * 0.8 * drift,
      this.place.y + Math.sin(this.time * 0.17 + 1.3) * 0.55 * drift - this.ndcSmooth.y * 0.5 * drift,
      0,
    );
    const sway = this.reducedMotion ? -0.25 : Math.sin(this.time * 0.35) * 0.32 - 0.22;
    this.points.rotation.set(0.12 + this.ndcSmooth.y * -0.15 + (this.reducedMotion ? 0 : Math.sin(this.time * 0.27) * 0.06), sway + this.ndcSmooth.x * 0.3, 0);
    this.points.scale.setScalar(this.place.s);
    this.points.updateMatrixWorld();

    // Cursor in the swarm's own space.
    const still = now - this.lastPointerMove > 1400;
    this.pointerActive = damp(this.pointerActive, still || this.reducedMotion ? 0 : 1, still ? 3 : 5, dt);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.hit)) {
      const local = this.points.worldToLocal(this.hit.clone());
      if (this.pointerLocal.x === 999) this.pointerLocal.copy(local);
      else this.pointerLocal.lerp(local, 1 - Math.exp(-10 * (dt || 1)));
    }
    u.uPointer!.value.copy(this.pointerLocal);
    u.uPointerStrength!.value = this.pointerActive * (1 - eased);

    u.uTime!.value = this.time;
    u.uIntro!.value = this.intro;
    u.uFlat!.value = eased;
  }
}
