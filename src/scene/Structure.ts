import {
  BoxGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { groundFragment, groundVertex, structureFragment, structureVertex } from "./shaders";

export interface StructureOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  /** "high" for desktops, "low" for phones and weak devices. */
  tier: "high" | "low";
  onReady?: (info: { columns: number; drawCalls: number }) => void;
  onContextLost?: () => void;
}

const PALETTE = {
  bg: new Color("#0a0e1a"),
  low: new Color("#151c2e"),
  high: new Color("#4a5468"),
  line: new Color("#b9bfcc"),
  warm: new Color("#b4cdff"),
  accent: new Color("#8db3ff"),
};

const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

/**
 * The hero scene: a procedural field of columns that reads as architecture.
 * One instanced draw call for the structure, one for the ground plane.
 */
export class Structure {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.5, 220);
  private material: ShaderMaterial;
  private groundMaterial: ShaderMaterial;
  private mesh: InstancedMesh;
  private ground: Mesh;
  private raycaster = new Raycaster();
  private plane = new Plane(new Vector3(0, 1, 0), 0);
  private ndc = new Vector2(0, 0);
  private ndcSmooth = new Vector2(0, 0);
  private pointerTarget = new Vector3(0, 0, 0);
  private pointerWorld = new Vector3(0, 0, 0);
  private pointerActive = 0;
  private lastPointerMove = 0;
  private flat = 0;
  private flatTarget = 0;
  private intro = 0;
  private time = 0;
  private raf = 0;
  private last = 0;
  private running = false;
  private visible = true;
  private frameSamples: number[] = [];
  private dprCap: number;
  private width = 1;
  private height = 1;
  private compact = false;
  private reducedMotion: boolean;
  private disposed = false;
  private onContextLost?: () => void;

  constructor(opts: StructureOptions) {
    this.reducedMotion = opts.reducedMotion;
    this.onContextLost = opts.onContextLost;
    this.dprCap = opts.tier === "high" ? 1.75 : 1.5;

    this.renderer = new WebGLRenderer({
      canvas: opts.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    this.renderer.setClearColor(PALETTE.bg, 1);
    opts.canvas.addEventListener("webglcontextlost", this.handleContextLost, false);

    const side = opts.tier === "high" ? 64 : 36;
    const spacing = 1;
    const extent = side * spacing;
    const count = side * side;

    const geometry = new BoxGeometry(1, 1, 1);
    geometry.translate(0, 0.5, 0);
    const data = new Float32Array(count * 3);
    let i = 0;
    for (let x = 0; x < side; x++) {
      for (let z = 0; z < side; z++) {
        data[i * 3] = (x - side / 2 + 0.5) * spacing;
        data[i * 3 + 1] = (z - side / 2 + 0.5) * spacing;
        data[i * 3 + 2] = Math.random();
        i++;
      }
    }
    geometry.setAttribute("aData", new InstancedBufferAttribute(data, 3));

    const fog = { uFogNear: { value: 34 }, uFogFar: { value: 92 } };
    this.material = new ShaderMaterial({
      vertexShader: structureVertex,
      fragmentShader: structureFragment,
      uniforms: {
        uTime: { value: 0 },
        uIntro: { value: this.reducedMotion ? 1 : 0 },
        uFlat: { value: 0 },
        uPointer: { value: new Vector2(999, 999) },
        uPointerStrength: { value: 0 },
        uExtent: { value: extent },
        uWidth: { value: spacing * 0.8 },
        uBg: { value: PALETTE.bg },
        uLow: { value: PALETTE.low },
        uHigh: { value: PALETTE.high },
        uLine: { value: PALETTE.line },
        uWarm: { value: PALETTE.warm },
        uAccent: { value: PALETTE.accent },
        ...fog,
      },
    });

    this.mesh = new InstancedMesh(geometry, this.material, count);
    const identity = new Matrix4();
    for (let k = 0; k < count; k++) this.mesh.setMatrixAt(k, identity);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this.groundMaterial = new ShaderMaterial({
      vertexShader: groundVertex,
      fragmentShader: groundFragment,
      uniforms: {
        uBg: { value: PALETTE.bg },
        uLine: { value: PALETTE.line },
        uSpacing: { value: spacing },
        uFlat: { value: 0 },
        ...fog,
      },
    });
    this.ground = new Mesh(new PlaneGeometry(260, 260), this.groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.002;
    this.scene.add(this.ground);

    if (this.reducedMotion) this.intro = 1;
    opts.onReady?.({ columns: count, drawCalls: 2 });
  }

  resize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.compact = this.width < 820;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.dprCap));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderOnce();
  }

  /** 0 = the built structure, 1 = flattened into a plan. */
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
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.ground.geometry.dispose();
    this.groundMaterial.dispose();
    this.renderer.dispose();
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.stop();
    this.onContextLost?.();
  };

  private tick = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.update(dt, now);
    this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
    this.raf = requestAnimationFrame(this.tick);
  };

  private renderOnce() {
    if (this.disposed) return;
    this.update(0, performance.now());
    this.renderer.render(this.scene, this.camera);
  }

  /** Drop the pixel ratio once if the first second of frames is slow. */
  private adapt(dt: number) {
    if (this.frameSamples.length > 90) return;
    this.frameSamples.push(dt);
    if (this.frameSamples.length === 90) {
      const sorted = [...this.frameSamples].sort((a, b) => a - b);
      const median = sorted[45] ?? 0;
      if (median > 1 / 40) {
        this.dprCap = 1;
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(this.width, this.height, false);
      }
    }
  }

  private update(dt: number, now: number) {
    const u = this.material.uniforms;
    if (!this.reducedMotion) {
      this.intro = Math.min(1, this.intro + dt / 2.6);
      this.flat = damp(this.flat, this.flatTarget, 6, dt);
    }
    const eased = this.flat * this.flat * (3 - 2 * this.flat);

    // Pointer: smoothed screen position, projected onto the ground plane.
    this.ndcSmooth.x = damp(this.ndcSmooth.x, this.ndc.x, 5, dt);
    this.ndcSmooth.y = damp(this.ndcSmooth.y, this.ndc.y, 5, dt);
    const idle = now - this.lastPointerMove > 2600;
    this.pointerActive = damp(this.pointerActive, idle || this.reducedMotion ? 0 : 1, idle ? 1.2 : 4, dt);

    // Camera: an elevated three-quarter view that settles towards a plan view.
    const drift = this.reducedMotion ? 0 : Math.sin(this.time * 0.07) * 0.06;
    const angle = 0.72 + drift + this.ndcSmooth.x * 0.05;
    const radius = this.compact ? 50 : 40;
    const elevation = (this.compact ? 34 : 24) + this.ndcSmooth.y * 1.4;
    const target = this.compact ? new Vector3(0, 2.5, 0) : new Vector3(-9.5, 1, 4.5);
    const from = new Vector3(Math.sin(angle) * radius + target.x, elevation, Math.cos(angle) * radius + target.z);
    const plan = new Vector3(target.x * 0.4, 64, target.z * 0.4 + 9);
    this.camera.position.lerpVectors(from, plan, eased);
    const look = target.clone().lerp(new Vector3(target.x * 0.4, 0, target.z * 0.4), eased);
    this.camera.lookAt(look);
    this.camera.updateMatrixWorld();

    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.pointerTarget)) {
      this.pointerWorld.x = damp(this.pointerWorld.x, this.pointerTarget.x, 7, dt || 1);
      this.pointerWorld.z = damp(this.pointerWorld.z, this.pointerTarget.z, 7, dt || 1);
    }

    u.uTime!.value = this.time;
    u.uIntro!.value = this.intro;
    u.uFlat!.value = eased;
    u.uPointer!.value.set(this.pointerWorld.x, this.pointerWorld.z);
    u.uPointerStrength!.value = this.pointerActive * (1 - eased);
    this.groundMaterial.uniforms.uFlat!.value = eased;
  }
}
