import { useEffect, useRef, useState } from "react";
import { profile } from "../data/profile";
import { projects } from "../data/projects";
import { signal, whenSet } from "../lib/intro";
import { gsap, lockScroll, prefersReducedMotion } from "../lib/motion";
import { LOGO_PATHS, LOGO_VIEWBOX } from "../lib/logo";

const SLATS = 8;
/** Tempo: 1 is the original choreography, higher is slower. The exit is slowed a little less. */
const PACE = 1.4;
const EXIT_PACE = 1.3;
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>_#*+=";
const NAME = profile.name.toUpperCase();

type Particles = {
  n: number;
  tx: Float32Array;
  ty: Float32Array;
  sx: Float32Array;
  sy: Float32Array;
  cx: Float32Array;
  cy: Float32Array;
  x: Float32Array;
  y: Float32Array;
  ox: Float32Array;
  oy: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  delay: Float32Array;
  dur: Float32Array;
  size: Float32Array;
  /** Dots that stay ice-blue once they land. */
  spark: Uint8Array;
};

/** Points on a grid inside the mark, at the size and place it occupies on screen. */
function sampleMark(box: DOMRect, vw: number, vh: number): Particles {
  // A visible dot matrix rather than a solid shape, so the vector fill has something to replace.
  const target = vw < 700 ? 950 : 1800;
  const area = box.width * box.height * 0.545;
  const step = Math.max(3.4, Math.sqrt(area / target));
  const w = Math.ceil(box.width);
  const h = Math.ceil(box.height);
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const c = off.getContext("2d", { willReadFrequently: true })!;
  const k = box.width / LOGO_VIEWBOX.w;
  c.scale(k, k);
  for (const d of LOGO_PATHS) c.fill(new Path2D(d));
  const data = c.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      const ix = Math.min(w - 1, Math.round(x));
      const iy = Math.min(h - 1, Math.round(y));
      if (data[(iy * w + ix) * 4 + 3]! > 128) pts.push(box.left + x, box.top + y);
    }
  }
  const n = pts.length / 2;
  const f = () => new Float32Array(n);
  const p: Particles = { n, tx: f(), ty: f(), sx: f(), sy: f(), cx: f(), cy: f(), x: f(), y: f(), ox: f(), oy: f(), vx: f(), vy: f(), delay: f(), dur: f(), size: f(), spark: new Uint8Array(n) };
  const mx = box.left + box.width / 2;
  const my = box.top + box.height / 2;
  const R = Math.hypot(vw, vh) * 0.62;
  for (let i = 0; i < n; i++) {
    const tx = pts[i * 2]!;
    const ty = pts[i * 2 + 1]!;
    p.tx[i] = tx;
    p.ty[i] = ty;
    // Start on a wide ring, then spiral in through a rotated control point.
    const a = Math.random() * Math.PI * 2;
    const r = R * (0.75 + Math.random() * 0.5);
    const sx = mx + Math.cos(a) * r;
    const sy = my + Math.sin(a) * r;
    p.sx[i] = sx;
    p.sy[i] = sy;
    const swirl = 1.05 + Math.random() * 0.5;
    const cr = 0.45 + Math.random() * 0.2;
    const dx = sx - mx;
    const dy = sy - my;
    p.cx[i] = mx + (dx * Math.cos(swirl) - dy * Math.sin(swirl)) * cr;
    p.cy[i] = my + (dx * Math.sin(swirl) + dy * Math.cos(swirl)) * cr;
    p.x[i] = sx;
    p.y[i] = sy;
    // Sweep left to right, so the S lands before the M.
    p.delay[i] = 0.12 + ((tx - box.left) / box.width) * 0.5 + Math.random() * 0.22;
    p.dur[i] = 0.8 + Math.random() * 0.45;
    p.size[i] = Math.min(step * 0.55, 1.5 + Math.random() * 0.8);
    p.spark[i] = Math.random() < 0.12 ? 1 : 0;
  }
  return p;
}

export default function Intro({ waitForScene }: { waitForScene: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mark = useRef<SVGSVGElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  // Plays on every full page load (including refresh); in-app navigation never remounts it.
  const [gone, setGone] = useState(false);
  const [touch] = useState(() => window.matchMedia("(hover: none)").matches);

  useEffect(() => {
    if (gone) {
      signal("introDone");
      return;
    }
    const el = root.current!;
    const cv = canvas.current!;
    const svg = mark.current!;
    const reduced = prefersReducedMotion();
    const html = document.documentElement;
    html.classList.add("intro-active");
    lockScroll(true);

    const g = cv.getContext("2d")!;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    let box = stage.current!.getBoundingClientRect();
    const P = reduced ? null : sampleMark(box, vw, vh);

    // Keep the formation centred if the viewport changes (mobile toolbars, rotation).
    const onResize = () => {
      size();
      const nb = stage.current!.getBoundingClientRect();
      if (P && box.width > 0) {
        const k = nb.width / box.width;
        const ox = box.left + box.width / 2;
        const oy = box.top + box.height / 2;
        const nx = nb.left + nb.width / 2;
        const ny = nb.top + nb.height / 2;
        const map = (xs: Float32Array, ys: Float32Array) => {
          for (let i = 0; i < P.n; i++) {
            xs[i] = nx + (xs[i]! - ox) * k;
            ys[i] = ny + (ys[i]! - oy) * k;
          }
        };
        map(P.tx, P.ty);
        map(P.sx, P.sy);
        map(P.cx, P.cy);
      }
      box = nb;
    };
    window.addEventListener("resize", onResize);

    // Pointer pushes settled particles around; they spring back.
    const pointer = { x: -9999, y: -9999 };
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // Real readiness, reported line by line.
    const ready = { fonts: false, scene: !waitForScene };
    const mark0 = (key: string) => el.querySelector(`[data-step="${key}"]`)?.setAttribute("data-state", "ok");
    let alive = true;
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!alive) return;
      ready.fonts = true;
      mark0("fonts");
    });
    if (waitForScene) {
      void whenSet("sceneReady").then(() => {
        if (!alive) return;
        ready.scene = true;
        mark0("scene");
      });
    } else {
      mark0("scene");
    }
    mark0("routes");

    let skip = false;
    const onSkip = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey)) return;
      skip = true;
    };
    window.addEventListener("keydown", onSkip);
    el.addEventListener("pointerdown", onSkip);

    const ctx = gsap.context(() => {}, el);
    const T_ASSEMBLE = 2.6;
    const t0 = performance.now();
    let last = t0;
    // Virtual clock: every timing below is written at pace 1 and stretched here.
    let clock = 0;
    let exitAt = -1;
    let shown = 0;
    let raf = 0;
    let nameDone = false;

    // ---- Entrance choreography (DOM layers) ----
    ctx.add(() => {
      if (reduced) {
        gsap.set(".intro-fill", { opacity: 1 });
        gsap.set(".intro-stroke", { opacity: 0 });
        gsap.from(".intro-hud, .intro-caption, .intro-stage", { autoAlpha: 0, duration: 0.4 });
        return;
      }
      const tl = gsap.timeline();
      tl.timeScale(1 / PACE);
      tl.from(".intro-grid", { autoAlpha: 0, scale: 1.12, duration: 1.4, ease: "expo.out" }, 0);
      tl.from(".intro-axis.x", { scaleX: 0, duration: 1.1, ease: "expo.inOut" }, 0.05);
      tl.from(".intro-axis.y", { scaleY: 0, duration: 1.1, ease: "expo.inOut" }, 0.12);
      tl.from(".intro-corner", { autoAlpha: 0, scale: 1.6, duration: 0.8, ease: "expo.out", stagger: 0.06 }, 0.3);
      tl.from(".intro-dim", { autoAlpha: 0, y: 6, duration: 0.6, ease: "power3.out" }, 0.55);
      tl.from(".intro-hud > *", { autoAlpha: 0, y: 10, duration: 0.8, ease: "power3.out", stagger: 0.06 }, 0.1);
      tl.from(".intro-glow", { autoAlpha: 0, scale: 0.6, duration: 2.2, ease: "power2.out" }, 0.3);
      tl.fromTo(".intro-stroke path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut", stagger: 0.08 }, 1.45);
      tl.to(".intro-fill", { opacity: 1, duration: 0.6, ease: "power2.out" }, 2.0);
      tl.to(".intro-stroke", { opacity: 0.35, duration: 0.6 }, 2.15);
      tl.fromTo(
        "#intro-shine",
        { attr: { x1: -160, x2: -20 } },
        { attr: { x1: LOGO_VIEWBOX.w + 20, x2: LOGO_VIEWBOX.w + 160 }, duration: 0.9, ease: "power2.inOut" },
        2.15,
      );
      tl.from(".intro-role", { autoAlpha: 0, y: 8, duration: 0.7, ease: "power3.out" }, 2.45);
    });

    const scramble = (t: number) => {
      const el2 = name.current;
      if (!el2 || nameDone) return;
      const start = reduced ? 0 : 1.75;
      if (t < start - 0.25) return;
      let out = "";
      let settled = 0;
      for (let i = 0; i < NAME.length; i++) {
        const ch = NAME[i]!;
        const at = start + i * 0.032;
        if (ch === " " || t >= at || reduced) {
          out += ch;
          settled++;
        } else {
          out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
      }
      el2.textContent = out;
      el2.style.opacity = "1";
      if (settled === NAME.length) nameDone = true;
    };

    const draw = (t: number, dt: number) => {
      g.clearRect(0, 0, vw, vh);
      if (!P) return;
      const exiting = exitAt >= 0;
      if (!exiting) {
        // Assembly, then a hand-off to the vector fill.
        const fade = t < 2.05 ? 1 : Math.max(0, 1 - (t - 2.05) / 0.5);
        if (fade <= 0) return;
        const R = 90;
        for (let pass = 0; pass < 2; pass++) {
          g.fillStyle = pass === 0 ? "#8db3ff" : "#ece6da";
          for (let i = 0; i < P.n; i++) {
            const p = Math.min(1, Math.max(0, (t - P.delay[i]!) / P.dur[i]!));
            if (p <= 0) continue;
            const settled = p >= 1;
            const blue = !settled || P.spark[i] === 1;
            if (blue !== (pass === 0)) continue;
            const e = 1 - Math.pow(1 - p, 4);
            const u = 1 - e;
            let x = u * u * P.sx[i]! + 2 * u * e * P.cx[i]! + e * e * P.tx[i]!;
            let y = u * u * P.sy[i]! + 2 * u * e * P.cy[i]! + e * e * P.ty[i]!;
            if (settled) {
              const dx = P.tx[i]! + P.ox[i]! - pointer.x;
              const dy = P.ty[i]! + P.oy[i]! - pointer.y;
              const d = Math.hypot(dx, dy);
              if (d < R && d > 0.01) {
                const f = (1 - d / R) ** 2 * 7;
                P.ox[i] = P.ox[i]! + (dx / d) * f;
                P.oy[i] = P.oy[i]! + (dy / d) * f;
              }
              P.ox[i] = P.ox[i]! * 0.9;
              P.oy[i] = P.oy[i]! * 0.9;
              x += P.ox[i]!;
              y += P.oy[i]!;
            }
            P.x[i] = x;
            P.y[i] = y;
            g.globalAlpha = Math.min(1, p * 2.5) * fade * (settled ? 0.95 : 0.75);
            const s = P.size[i]!;
            g.fillRect(x - s / 2, y - s / 2, s, s);
          }
        }
        g.globalAlpha = 1;
        return;
      }
      // Exit: the mark sheds its particles outward.
      const te = t - exitAt;
      const a = Math.max(0, 1 - te / 1.1);
      if (a <= 0) return;
      const drag = Math.exp(-dt * 2.6);
      g.fillStyle = "#8db3ff";
      for (let i = 0; i < P.n; i++) {
        P.vx[i] = P.vx[i]! * drag;
        P.vy[i] = P.vy[i]! * drag + 90 * dt;
        P.x[i] = P.x[i]! + P.vx[i]! * dt;
        P.y[i] = P.y[i]! + P.vy[i]! * dt;
        g.globalAlpha = a * (0.35 + (i % 7) / 10);
        const s = P.size[i]!;
        g.fillRect(P.x[i]! - s / 2, P.y[i]! - s / 2, s, s);
      }
      g.globalAlpha = 1;
    };

    const finish = () => {
      html.classList.remove("intro-active");
      setGone(true);
    };

    const exit = (t: number) => {
      exitAt = t;
      el.setAttribute("data-phase", "exit");
      for (const k of ["fonts", "scene", "routes", "ready"]) mark0(k);
      if (shown < 100 && count.current) count.current.textContent = "100";
      if (name.current) {
        name.current.textContent = NAME;
        name.current.style.opacity = "1";
      }
      if (P) {
        const mx = box.left + box.width / 2;
        const my = box.top + box.height / 2;
        for (let i = 0; i < P.n; i++) {
          // Particles that already handed off to the fill reappear where the mark is.
          if (t > 2.3) {
            P.x[i] = P.tx[i]!;
            P.y[i] = P.ty[i]!;
          }
          const dx = P.x[i]! - mx;
          const dy = P.y[i]! - my;
          const d = Math.hypot(dx, dy) || 1;
          const sp = 260 + Math.random() * 900;
          P.vx[i] = (dx / d) * sp + (-dy / d) * sp * 0.35 + (Math.random() - 0.5) * 120;
          P.vy[i] = (dy / d) * sp + (dx / d) * sp * 0.35 + (Math.random() - 0.5) * 120;
        }
      }
      ctx.add(() => {
        const tl = gsap.timeline({ onComplete: finish });
        if (!reduced) tl.timeScale(1 / EXIT_PACE);
        if (reduced) {
          tl.to(el, { autoAlpha: 0, duration: 0.35 });
          tl.add(() => {
            lockScroll(false);
            signal("introDone");
          }, 0);
          return;
        }
        gsap.killTweensOf(".intro-fill, .intro-stroke, .intro-stroke path, .intro-role, #intro-shine");
        gsap.set(".intro-fill", { opacity: 1 });
        // Fly the mark into the navbar logo, if it is on screen.
        const navLogo = document.querySelector<SVGElement>(".nav-logo");
        const to = navLogo?.getBoundingClientRect();
        const from = svg.getBoundingClientRect();
        tl.to(".intro-stroke", { opacity: 0, duration: 0.25 }, 0);
        tl.to(".intro-hud, .intro-caption, .intro-axis, .intro-corner, .intro-dim, .intro-glow, .intro-grid", { autoAlpha: 0, duration: 0.35, ease: "power2.out" }, 0);
        if (to && to.width > 0 && to.top > -to.height && from.width > 0) {
          tl.to(svg, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, transformOrigin: "0 0", duration: 1.05, ease: "expo.inOut" }, 0.05);
        } else {
          tl.to(svg, { scale: 0.6, autoAlpha: 0, duration: 0.6, ease: "power3.in" }, 0.05);
        }
        tl.to(".intro-slats > i", { scaleY: 0, duration: 0.95, ease: "expo.inOut", stagger: { each: 0.045, from: "center" } }, 0.12);
        tl.add(() => {
          lockScroll(false);
          signal("introDone");
        }, 0.45);
      });
    };

    const frame = (now: number) => {
      const pace = reduced ? 1 : exitAt >= 0 ? EXIT_PACE : PACE;
      const real = (now - last) / 1000;
      last = now;
      // The clock tracks wall time (so slow devices don't stretch it); physics steps stay small.
      clock += Math.min(0.25, real) / pace;
      const dt = Math.min(0.05, real) / pace;
      const t = clock;
      const isReady = ready.fonts && ready.scene;
      if (exitAt < 0) {
        const time = Math.min(1, t / (reduced ? 0.5 : T_ASSEMBLE));
        const target = 100 * Math.min(time, isReady ? 1 : 0.9);
        shown += (target - shown) * Math.min(1, dt * 10);
        if (count.current) count.current.textContent = String(Math.round(shown)).padStart(3, "0");
        const minT = reduced ? 0.5 : T_ASSEMBLE;
        if (skip || (t >= minT && isReady) || t >= minT + 3) exit(t);
      }
      scramble(t);
      draw(t, dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ctx.revert();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onSkip);
      el.removeEventListener("pointerdown", onSkip);
      el.removeAttribute("data-phase");
      html.classList.remove("intro-active");
      lockScroll(false);
    };
  }, [gone, waitForScene]);

  if (gone) return null;
  return (
    <div ref={root} className="intro" role="status" aria-live="polite">
      <span className="sr-only">Loading the portfolio of {profile.name}</span>
      <div className="intro-slats" aria-hidden="true">
        {Array.from({ length: SLATS }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="intro-grid" aria-hidden="true" />
      <div className="intro-glow" aria-hidden="true" />
      <i className="intro-axis x" aria-hidden="true" />
      <i className="intro-axis y" aria-hidden="true" />
      <canvas ref={canvas} className="intro-canvas" aria-hidden="true" />

      <div ref={stage} className="intro-stage" aria-hidden="true">
        <span className="intro-corner tl" />
        <span className="intro-corner tr" />
        <span className="intro-corner bl" />
        <span className="intro-corner br" />
        <span className="intro-dim w">{LOGO_VIEWBOX.w}</span>
        <span className="intro-dim h">{LOGO_VIEWBOX.h}</span>
        <svg ref={mark} className="intro-mark" viewBox={`0 0 ${LOGO_VIEWBOX.w} ${LOGO_VIEWBOX.h}`}>
          <defs>
            <linearGradient id="intro-shine" gradientUnits="userSpaceOnUse" x1="-160" y1="0" x2="-20" y2="40">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="intro-fill">
            {LOGO_PATHS.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <g className="intro-shine" fill="url(#intro-shine)">
            {LOGO_PATHS.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <g className="intro-stroke">
            {LOGO_PATHS.map((d) => (
              <path key={d} d={d} pathLength={1} />
            ))}
          </g>
        </svg>
      </div>

      <div className="intro-caption" aria-hidden="true">
        <span ref={name} className="intro-name">
          {NAME}
        </span>
        <span className="intro-role">
          {profile.role} — {profile.location.split(",")[0]}, India
        </span>
      </div>

      <div className="intro-hud" aria-hidden="true">
        <span className="intro-hud-tr">{profile.place}</span>
        <ul className="intro-log">
          <li data-step="fonts">
            <b />
            fonts <em>geist · geist mono</em>
          </li>
          <li data-step="scene">
            <b />
            {waitForScene ? (
              <>
                scene <em>three.js</em>
              </>
            ) : (
              <>
                route <em>{window.location.pathname}</em>
              </>
            )}
          </li>
          <li data-step="routes">
            <b />
            work <em>{projects.length} case studies</em>
          </li>
          <li data-step="ready">
            <b />
            ready
          </li>
        </ul>
        <div className="intro-count">
          <span ref={count}>000</span>
          <small>{touch ? "Tap to skip" : "Press any key to skip"}</small>
        </div>
      </div>
    </div>
  );
}
