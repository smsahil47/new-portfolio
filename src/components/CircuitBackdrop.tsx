import { useEffect, useRef } from "react";
import { ENQUIRY_SENT } from "../lib/contact";
import { prefersReducedMotion } from "../lib/motion";

type Trace = { pts: Float32Array; cum: Float32Array; len: number; vx: number; vy: number };
type Pulse = { t: Trace; d: number; speed: number; tail: number; bright: boolean };

const G = 26; // routing grid, px
const DIRS: [number, number][] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

type Rect = { x0: number; y0: number; x1: number; y1: number };

/**
 * Route PCB-style traces from the edges inward: straight runs, 45° turns, no crossings.
 * `keepOut` areas (the text column) stay clear, the way a board keeps copper away from a part.
 */
function route(w: number, h: number, keepOut: Rect[]): Trace[] {
  const cols = Math.ceil(w / G) + 1;
  const rows = Math.ceil(h / G) + 1;
  const used = new Uint8Array(cols * rows);
  let blockedCells = 0;
  for (const k of keepOut) {
    for (let r = Math.max(0, Math.floor(k.y0 / G)); r <= Math.min(rows - 1, Math.ceil(k.y1 / G)); r++) {
      for (let c = Math.max(0, Math.floor(k.x0 / G)); c <= Math.min(cols - 1, Math.ceil(k.x1 / G)); c++) {
        if (!used[r * cols + c]) blockedCells++;
        used[r * cols + c] = 1;
      }
    }
  }
  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && !used[r * cols + c];
  const target = Math.round(((cols * rows - blockedCells) * G * G) / 26000);
  const traces: Trace[] = [];
  for (let attempt = 0; attempt < target * 6 && traces.length < target; attempt++) {
    const side = Math.random();
    let c: number, r: number, dir: number;
    if (side < 0.36) [c, r, dir] = [0, (Math.random() * rows) | 0, 0];
    else if (side < 0.72) [c, r, dir] = [cols - 1, (Math.random() * rows) | 0, 4];
    else if (side < 0.86) [c, r, dir] = [(Math.random() * cols) | 0, 0, 2];
    else [c, r, dir] = [(Math.random() * cols) | 0, rows - 1, 6];
    if (!free(c, r)) continue;
    const cells: [number, number][] = [[c, r]];
    const turns: [number, number][] = [[c, r]];
    const home = dir;
    const segments = 3 + ((Math.random() * 5) | 0);
    let blocked = false;
    for (let s = 0; s < segments && !blocked; s++) {
      if (s > 0) {
        const turn = Math.random() < 0.5 ? 1 : -1;
        const next = (dir + turn + 8) % 8;
        // Never turn back toward the edge the trace came from.
        const back = (home + 4) % 8;
        if (next !== back && (next + 1) % 8 !== back && (next + 7) % 8 !== back) dir = next;
      }
      const run = 2 + ((Math.random() * 6) | 0);
      for (let k = 0; k < run; k++) {
        const [dx, dy] = DIRS[dir]!;
        const nc = c + dx;
        const nr = r + dy;
        // Diagonals must not cut through a neighbour's corner.
        if (!free(nc, nr) || (dx && dy && (!free(c + dx, r) || !free(c, r + dy)))) {
          blocked = true;
          break;
        }
        c = nc;
        r = nr;
        cells.push([c, r]);
      }
      turns.push([c, r]);
    }
    if (cells.length < 5) continue;
    for (const [cc, rr] of cells) used[rr * cols + cc] = 1;
    // Keep a one-cell clearance around the end via.
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (free(c + dx, r + dy)) used[(r + dy) * cols + c + dx] = 1;
    const uniq = turns.filter((p, i) => i === 0 || p[0] !== turns[i - 1]![0] || p[1] !== turns[i - 1]![1]);
    const pts = new Float32Array(uniq.length * 2);
    const cum = new Float32Array(uniq.length);
    uniq.forEach(([cc, rr], i) => {
      pts[i * 2] = cc * G;
      pts[i * 2 + 1] = rr * G;
      if (i > 0) cum[i] = cum[i - 1]! + Math.hypot(pts[i * 2]! - pts[i * 2 - 2]!, pts[i * 2 + 1]! - pts[i * 2 - 1]!);
    });
    const n = uniq.length - 1;
    traces.push({ pts, cum, len: cum[n]!, vx: pts[n * 2]!, vy: pts[n * 2 + 1]! });
  }
  return traces;
}

function at(t: Trace, d: number): [number, number, number] {
  const n = t.cum.length;
  let i = 1;
  while (i < n - 1 && t.cum[i]! < d) i++;
  const a = t.cum[i - 1]!;
  const seg = t.cum[i]! - a || 1;
  const k = Math.min(1, Math.max(0, (d - a) / seg));
  return [t.pts[(i - 1) * 2]! + (t.pts[i * 2]! - t.pts[(i - 1) * 2]!) * k, t.pts[(i - 1) * 2 + 1]! + (t.pts[i * 2 + 1]! - t.pts[(i - 1) * 2 + 1]!) * k, i];
}

/**
 * A routed circuit board behind its parent element. Signals run along the traces. With `reactive`,
 * typing in a form inside the parent sends one and a sent enquiry lights every trace.
 * `keepOut` selectors mark content the traces route around. Animates only while on screen.
 */
export default function CircuitBackdrop({ keepOut: keepOutList = [], reactive = false }: { keepOut?: string[]; reactive?: boolean }) {
  // Stable across renders for the effect below.
  const keepOutKey = keepOutList.join("|");
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boardCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = wrap.current!;
    const section = host.parentElement!;
    const keepOutSelectors = keepOutKey ? keepOutKey.split("|") : [];
    const cv = canvas.current!;
    const g = cv.getContext("2d")!;
    const reduced = prefersReducedMotion();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let traces: Trace[] = [];
    const board = boardCanvas.current!;
    const pulses: Pulse[] = [];
    const glow = new Map<Trace, number>();
    let pointed = false;

    // Pre-rendered soft dot for pulse heads and via flashes.
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    {
      const s = sprite.getContext("2d")!;
      const grad = s.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(200,220,255,1)");
      grad.addColorStop(0.25, "rgba(141,179,255,0.55)");
      grad.addColorStop(1, "rgba(141,179,255,0)");
      s.fillStyle = grad;
      s.fillRect(0, 0, 64, 64);
    }

    const fadeH = () => Math.min(140, h * 0.12);
    const edge = (y: number) => Math.max(0, Math.min(1, y / fadeH(), (h - y) / fadeH()));

    // The routed board is static: drawn once per layout, on its own layer.
    const paintBoard = () => {
      const b = board.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.clearRect(0, 0, w, h);
      b.lineJoin = "round";
      b.lineCap = "round";
      b.lineWidth = 1;
      b.strokeStyle = "rgba(141,179,255,0.13)";
      b.beginPath();
      for (const t of traces) {
        b.moveTo(t.pts[0]!, t.pts[1]!);
        for (let i = 2; i < t.pts.length; i += 2) b.lineTo(t.pts[i]!, t.pts[i + 1]!);
      }
      b.stroke();
      for (const t of traces) {
        b.beginPath();
        b.arc(t.vx, t.vy, 3.2, 0, Math.PI * 2);
        b.fillStyle = "#0a0e1a";
        b.fill();
        b.strokeStyle = "rgba(141,179,255,0.32)";
        b.stroke();
      }
      // Fade the top and bottom edges into the neighbouring sections (baked once, not a live CSS mask).
      const f = fadeH() / h;
      const fade = b.createLinearGradient(0, 0, 0, h);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(f, "#000");
      fade.addColorStop(1 - f, "#000");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      b.globalCompositeOperation = "destination-in";
      b.fillStyle = fade;
      b.fillRect(0, 0, w, h);
      b.globalCompositeOperation = "source-over";
    };

    const keepOut = (sr: DOMRect): Rect[] => {
      const m = 22;
      const rects: Rect[] = [];
      for (const sel of keepOutSelectors) {
        for (const el of section.querySelectorAll<HTMLElement>(sel)) {
          const a = el.getBoundingClientRect();
          if (!a.width || !a.height) continue;
          // A sticky element travels with the scroll, so keep its whole lane clear.
          const lane = getComputedStyle(el).position === "sticky" ? el.parentElement?.getBoundingClientRect() : null;
          const top = lane ? lane.top : a.top;
          const bottom = lane ? lane.bottom : a.bottom;
          rects.push({ x0: a.left - sr.left - m, y0: top - sr.top - m, x1: a.right - sr.left + m, y1: bottom - sr.top + m });
        }
      }
      return rects;
    };

    const resize = () => {
      const r = section.getBoundingClientRect();
      const nw = Math.round(r.width);
      const nh = Math.round(r.height);
      if (nw === w && Math.abs(nh - h) < 40 && traces.length) return;
      w = nw;
      h = nh;
      for (const c of [cv, board]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
      }
      traces = route(w, h, keepOut(r));
      if (!pointed) {
        host.style.setProperty("--mx", `${Math.round(w * 0.62)}px`);
        host.style.setProperty("--my", `${Math.round(h * 0.35)}px`);
      }
      pulses.length = 0;
      glow.clear();
      paintBoard();
    };

    const spawn = (bright: boolean, t?: Trace) => {
      const trace = t ?? traces[(Math.random() * traces.length) | 0];
      if (!trace || pulses.length > 70) return;
      pulses.push({ t: trace, d: 0, speed: bright ? 420 + Math.random() * 200 : 150 + Math.random() * 130, tail: bright ? 90 : 60, bright });
    };

    const draw = (dt: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      g.lineJoin = "round";
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]!;
        p.d += p.speed * dt;
        const head = Math.min(p.d, p.t.len);
        const tail = Math.max(0, p.d - p.tail);
        if (tail >= p.t.len) {
          glow.set(p.t, 1);
          pulses.splice(i, 1);
          continue;
        }
        const [hx, hy, hi] = at(p.t, head);
        const e = edge(hy);
        const [tx, ty, ti] = at(p.t, tail);
        const grad = g.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, "rgba(141,179,255,0)");
        grad.addColorStop(1, p.bright ? "rgba(214,228,255,0.95)" : "rgba(141,179,255,0.75)");
        g.strokeStyle = grad;
        g.lineWidth = p.bright ? 1.8 : 1.4;
        g.globalAlpha = e;
        g.beginPath();
        g.moveTo(tx, ty);
        for (let k = ti; k < hi; k++) g.lineTo(p.t.pts[k * 2]!, p.t.pts[k * 2 + 1]!);
        g.lineTo(hx, hy);
        g.stroke();
        if (p.d <= p.t.len) {
          const s = p.bright ? 26 : 18;
          g.globalAlpha = (p.bright ? 0.9 : 0.6) * e;
          g.drawImage(sprite, hx - s / 2, hy - s / 2, s, s);
          g.globalAlpha = 1;
        }
      }
      // Vias flash when a signal arrives.
      for (const [t, v] of glow) {
        const nv = v - dt * 1.4;
        if (nv <= 0) {
          glow.delete(t);
          continue;
        }
        glow.set(t, nv);
        g.globalAlpha = nv * edge(t.vy);
        g.drawImage(sprite, t.vx - 16, t.vy - 16, 32, 32);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    };

    // Cursor spotlight on the blueprint grid (CSS reads the variables).
    const onPointer = (e: PointerEvent) => {
      pointed = true;
      const r = section.getBoundingClientRect();
      host.style.setProperty("--mx", `${e.clientX - r.left}px`);
      host.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    const onInput = () => spawn(true);
    const onSent = () => {
      for (const t of traces) spawn(true, t);
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(section);
    resize();

    if (reduced) {
      return () => ro.disconnect();
    }

    let raf = 0;
    let last = 0;
    let visible = false;
    let nextAmbient = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      nextAmbient -= dt;
      if (nextAmbient <= 0) {
        spawn(false);
        nextAmbient = 0.18 + Math.random() * 0.35;
      }
      draw(dt);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(section);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    section.addEventListener("pointermove", onPointer, { passive: true });
    if (reactive) {
      section.addEventListener("input", onInput);
      window.addEventListener(ENQUIRY_SENT, onSent);
    }

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      section.removeEventListener("pointermove", onPointer);
      section.removeEventListener("input", onInput);
      window.removeEventListener(ENQUIRY_SENT, onSent);
    };
  }, [keepOutKey, reactive]);

  return (
    <div ref={wrap} className="circuit" aria-hidden="true">
      <div className="circuit-grid" />
      <canvas ref={boardCanvas} className="circuit-canvas" />
      <canvas ref={canvas} className="circuit-canvas" />
    </div>
  );
}
