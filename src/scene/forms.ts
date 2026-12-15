import { LOGO_PATHS, LOGO_VIEWBOX } from "../lib/logo";

// Particle forms for the hero swarm. Each builder returns n target positions plus a glow per point.

/** A point cloud for one form: positions and how brightly each point should glow. */
export interface Form {
  pos: Float32Array;
  glow: Float32Array;
}

/** Every form is scaled to fit this box (world units, before the scene's own scale). */
export const FIT_W = 13;
export const FIT_H = 11;
/** How far the scene turns a form either way as it sways. */
const SWAY = 0.55;

export const rand =(a: number, b: number) => a + Math.random() * (b - a);

export function makeForm(n: number, emit: (push: (x: number, y: number, z: number, g: number) => void, n: number) => void): Form {
  const pos = new Float32Array(n * 3);
  const glow = new Float32Array(n);
  let i = 0;
  const push = (x: number, y: number, z: number, g: number) => {
    if (i >= n) return;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    glow[i] = g;
    i++;
  };
  emit(push, n);
  // Centre the drawn shape and fit it to one shared box, so every form has the same footprint
  // and none can reach the edge of the hero. Bounds ignore the sparsest 0.1% on each side.
  // A random sample is plenty to find the bounds, and keeps the build short enough not to delay a frame.
  if (i > 100) {
    const m = Math.min(i, 4000);
    const xs = new Float32Array(m);
    const ys = new Float32Array(m);
    // Width as seen across the scene's sway (it turns about ±0.55 rad), so deep forms count their depth.
    const swung = new Float32Array(m * 2);
    const c = Math.cos(SWAY);
    const sn = Math.sin(SWAY);
    for (let s = 0; s < m; s++) {
      const k = m === i ? s : Math.floor(Math.random() * i);
      const x = pos[k * 3]!;
      const z = pos[k * 3 + 2]!;
      xs[s] = x;
      ys[s] = pos[k * 3 + 1]!;
      swung[s * 2] = x * c + z * sn;
      swung[s * 2 + 1] = x * c - z * sn;
    }
    xs.sort();
    ys.sort();
    swung.sort();
    const lo = Math.floor(m * 0.001);
    const hi = m - 1 - lo;
    const x0 = xs[lo]!, x1 = xs[hi]!, y0 = ys[lo]!, y1 = ys[hi]!;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const lo2 = Math.floor(m * 2 * 0.001);
    const width = Math.max(x1 - x0, swung[m * 2 - 1 - lo2]! - swung[lo2]!);
    const fit = Math.min(FIT_W / (width || 1), FIT_H / (y1 - y0 || 1));
    for (let k = 0; k < i; k++) {
      pos[k * 3] = (pos[k * 3]! - cx) * fit;
      pos[k * 3 + 1] = (pos[k * 3 + 1]! - cy) * fit;
      pos[k * 3 + 2] = pos[k * 3 + 2]! * fit;
    }
  }
  // Anything left over drifts as faint dust around the form.
  // It gathers around the shape and thins out smoothly, so it never forms a visible box or spills toward the headline.
  const soft = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  while (i < n) push(soft() * FIT_W * 0.62, soft() * FIT_H * 0.62, soft() * 3, 0.05);
  // Shuffle so particles travel between unrelated parts of each form.
  for (let k = n - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    for (let c = 0; c < 3; c++) {
      const t = pos[k * 3 + c]!;
      pos[k * 3 + c] = pos[j * 3 + c]!;
      pos[j * 3 + c] = t;
    }
    const g = glow[k]!;
    glow[k] = glow[j]!;
    glow[j] = g;
  }
  return { pos, glow };
}

export const segment = (push: (x: number, y: number, z: number, g: number) => void, a: number[], b: number[], count: number, g: number, jitter = 0.05) => {
  for (let k = 0; k < count; k++) {
    const t = Math.random();
    push(
      a[0]! + (b[0]! - a[0]!) * t + rand(-jitter, jitter),
      a[1]! + (b[1]! - a[1]!) * t + rand(-jitter, jitter),
      a[2]! + (b[2]! - a[2]!) * t + rand(-jitter, jitter),
      g,
    );
  }
};

/** A wireframe planet with data arcs between cities and two orbit rings. */
export function globe(n: number) {
  return makeForm(n, (push) => {
    const R = 6.6;
    const onSphere = (lat: number, lon: number, r = R) => [r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(lon)];
    // Surface haze.
    for (let k = 0; k < n * 0.36; k++) {
      const y = 1 - (2 * k) / (n * 0.36);
      const r = Math.sqrt(1 - y * y);
      const th = k * 2.39996;
      push(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R, 0.12);
    }
    // Graticule.
    for (let k = 0; k < n * 0.28; k++) {
      const meridian = Math.random() < 0.5;
      const lat = meridian ? rand(-Math.PI / 2, Math.PI / 2) : Math.round(rand(-4, 4)) * (Math.PI / 10);
      const lon = meridian ? Math.round(rand(0, 12)) * (Math.PI / 6) : rand(0, Math.PI * 2);
      const p = onSphere(lat, lon);
      push(p[0]!, p[1]!, p[2]!, 0.55);
    }
    // Data arcs between random "cities", lifted off the surface.
    const arcs = 28;
    for (let c = 0; c < arcs; c++) {
      const la1 = rand(-1.1, 1.1);
      const lo1 = rand(0, Math.PI * 2);
      const la2 = la1 + rand(-0.5, 0.5);
      const lo2 = lo1 + rand(-0.9, 0.9);
      const per = Math.floor((n * 0.16) / arcs);
      for (let k = 0; k < per; k++) {
        const t = k / per;
        const lift = 1 + Math.sin(t * Math.PI) * 0.16;
        const p = onSphere(la1 + (la2 - la1) * t, lo1 + (lo2 - lo1) * t, R * lift);
        push(p[0]! + rand(-0.025, 0.025), p[1]!, p[2]! + rand(-0.025, 0.025), 0.8 + (k % 11 === 0 ? 0.9 : 0));
      }
      const end = onSphere(la2, lo2);
      for (let k = 0; k < 40; k++) push(end[0]! + rand(-0.12, 0.12), end[1]! + rand(-0.12, 0.12), end[2]! + rand(-0.12, 0.12), 1.8);
    }
    // Orbit rings.
    for (let k = 0; k < n * 0.14; k++) {
      const outer = Math.random() < 0.5;
      const r = outer ? 10.2 : 8.6;
      const t = rand(0, Math.PI * 2);
      const tilt = outer ? 0.42 : -0.28;
      const x = Math.cos(t) * r;
      const z = Math.sin(t) * r;
      push(x, z * Math.sin(tilt) + rand(-0.04, 0.04), z * Math.cos(tilt), outer ? 0.4 : 0.7);
    }
  });
}

/** A chip seen at an angle: package, a grid of cores on the die, pins, and traces running off the board. */
export function chip(n: number) {
  const tiltX = -0.95;
  const tiltY = 0.55;
  const rot = (x: number, y: number, z: number): [number, number, number] => {
    const y1 = y * Math.cos(tiltX) - z * Math.sin(tiltX);
    const z1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
    return [x * Math.cos(tiltY) + z1 * Math.sin(tiltY), y1, -x * Math.sin(tiltY) + z1 * Math.cos(tiltY)];
  };
  return makeForm(n, (raw) => {
    const push = (x: number, y: number, z: number, g: number) => {
      const p = rot(x, z, y);
      raw(p[0], p[1], p[2], g);
    };
    const P = 4.6;
    // Package surface and edge.
    for (let k = 0; k < n * 0.12; k++) push(rand(-P, P), rand(-P, P), 0.3, 0.12);
    for (let k = 0; k < n * 0.06; k++) {
      const s = rand(-P, P);
      const side = Math.floor(rand(0, 4));
      const [x, y] = side === 0 ? [s, -P] : side === 1 ? [s, P] : side === 2 ? [-P, s] : [P, s];
      push(x, y, rand(-0.3, 0.3), 0.6);
    }
    // Die with a 4x4 grid of cores.
    const D = 3;
    for (let k = 0; k < n * 0.1; k++) push(rand(-D, D), rand(-D, D), 0.45, 0.35);
    const cell = (2 * D) / 4;
    for (let cx = 0; cx < 4; cx++) {
      for (let cy = 0; cy < 4; cy++) {
        const x0 = -D + cx * cell + 0.12;
        const y0 = -D + cy * cell + 0.12;
        const s = cell - 0.24;
        const hotCore = (cx * 7 + cy * 3) % 5 === 0;
        const per = Math.floor((n * 0.16) / 16);
        for (let k = 0; k < per; k++) {
          const edge = Math.random() < 0.6;
          if (edge) {
            const t = rand(0, s);
            const side = Math.floor(rand(0, 4));
            const [x, y] = side === 0 ? [x0 + t, y0] : side === 1 ? [x0 + t, y0 + s] : side === 2 ? [x0, y0 + t] : [x0 + s, y0 + t];
            push(x, y, 0.5, hotCore ? 1.7 : 0.9);
          } else {
            push(x0 + rand(0, s), y0 + rand(0, s), 0.5, hotCore ? 1.1 : 0.35);
          }
        }
      }
    }
    // Pins and the traces that leave them.
    const pins = 12;
    for (let side = 0; side < 4; side++) {
      for (let p = 0; p < pins; p++) {
        const s = -P + 0.5 + (p * (2 * P - 1)) / (pins - 1);
        const dir = side === 0 ? [0, -1] : side === 1 ? [0, 1] : side === 2 ? [-1, 0] : [1, 0];
        const base = side < 2 ? [s, dir[1]! * P] : [dir[0]! * P, s];
        // pin
        segment(push, [base[0]!, base[1]!, 0], [base[0]! + dir[0]! * 0.9, base[1]! + dir[1]! * 0.9, 0], 60, 0.8, 0.07);
        // trace with a 45° jog
        const len1 = rand(0.6, 1.8);
        const jog = (p % 3) - 1;
        const a = [base[0]! + dir[0]! * 0.9, base[1]! + dir[1]! * 0.9];
        const b = [a[0]! + dir[0]! * len1, a[1]! + dir[1]! * len1];
        const c = [b[0]! + dir[0]! * 1 + (side < 2 ? jog : 0), b[1]! + dir[1]! * 1 + (side < 2 ? 0 : jog)];
        const e = [c[0]! + dir[0]! * rand(0.8, 2.2), c[1]! + dir[1]! * rand(0.8, 2.2)];
        segment(push, [a[0]!, a[1]!, -0.2], [b[0]!, b[1]!, -0.2], 70, 0.45, 0.03);
        segment(push, [b[0]!, b[1]!, -0.2], [c[0]!, c[1]!, -0.2], 30, 0.45, 0.03);
        segment(push, [c[0]!, c[1]!, -0.2], [e[0]!, e[1]!, -0.2], 90, 0.45, 0.03);
        for (let k = 0; k < 18; k++) push(e[0]! + rand(-0.1, 0.1), e[1]! + rand(-0.1, 0.1), -0.2, 1.6);
      }
    }
  });
}

/** A terminal window with a big </> in it and a prompt line. */
export function terminal(n: number) {
  return makeForm(n, (push) => {
    const W = 8.4;
    const H = 5.6;
    const depth = () => rand(-0.5, 0.5);
    // Frame and title bar.
    for (let k = 0; k < n * 0.14; k++) {
      const t = Math.random();
      const side = Math.floor(rand(0, 5));
      if (side === 0) push(-W + t * 2 * W, H, depth() * 0.3, 0.7);
      else if (side === 1) push(-W + t * 2 * W, -H, depth() * 0.3, 0.7);
      else if (side === 2) push(-W, -H + t * 2 * H, depth() * 0.3, 0.7);
      else if (side === 3) push(W, -H + t * 2 * H, depth() * 0.3, 0.7);
      else push(-W + t * 2 * W, H - 1.1, depth() * 0.3, 0.4);
    }
    for (let dot = 0; dot < 3; dot++) for (let k = 0; k < 220; k++) {
      const a = rand(0, Math.PI * 2);
      const r = Math.sqrt(Math.random()) * 0.28;
      push(-W + 0.8 + dot * 0.8 + Math.cos(a) * r, H - 0.55 + Math.sin(a) * r, 0, 1.3);
    }
    // Faint backplate.
    for (let k = 0; k < n * 0.12; k++) push(rand(-W, W), rand(-H, H - 1.1), -0.6, 0.06);
    // </> glyph, thick strokes with depth.
    const strokes: [number[], number[]][] = [
      [[-2.6, 2.4], [-5.2, -0.2]],
      [[-5.2, -0.2], [-2.6, -2.8]],
      [[1.1, 2.9], [-1.1, -3.3]],
      [[2.6, 2.4], [5.2, -0.2]],
      [[5.2, -0.2], [2.6, -2.8]],
    ];
    const per = Math.floor((n * 0.46) / strokes.length);
    for (const [a, b] of strokes) {
      const dx = b[0]! - a[0]!;
      const dy = b[1]! - a[1]!;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len;
      const ny = dx / len;
      for (let k = 0; k < per; k++) {
        const t = Math.random();
        const w = rand(-0.38, 0.38);
        const edge = Math.abs(w) > 0.3 ? 0.6 : 0;
        push(a[0]! + dx * t + nx * w, a[1]! + dy * t + ny * w - 0.2, depth(), 1.0 + edge);
      }
    }
    // Prompt with a cursor block.
    segment(push, [-W + 0.8, -H + 0.9, 0], [-W + 1.4, -H + 0.9, 0], 200, 1.2, 0.08);
    for (let k = 0; k < 900; k++) push(rand(-W + 1.8, -W + 2.4), rand(-H + 0.55, -H + 1.25), rand(-0.1, 0.1), 1.7);
  });
}

/** The SM monogram, sampled from the logo's own vector paths. */
export function monogram(n: number) {
  const w = LOGO_VIEWBOX.w;
  const h = LOGO_VIEWBOX.h;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  for (const d of LOGO_PATHS) ctx.fill(new Path2D(d));
  const data = ctx.getImageData(0, 0, w, h).data;
  const inside: [number, number][] = [];
  const edge: [number, number][] = [];
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4 + 3]!);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (at(x, y) < 128) continue;
      if (at(x - 2, y) < 128 || at(x + 2, y) < 128 || at(x, y - 2) < 128 || at(x, y + 2) < 128) edge.push([x, y]);
      else inside.push([x, y]);
    }
  }
  const scale = 14 / w;
  return makeForm(n, (push, total) => {
    const map = (p: [number, number], z: number, g: number) => push((p[0] - w / 2) * scale + rand(-0.03, 0.03), -(p[1] - h / 2) * scale + rand(-0.03, 0.03), z, g);
    for (let k = 0; k < total * 0.36; k++) map(edge[Math.floor(Math.random() * edge.length)]!, rand(-0.3, 0.3), 1.2);
    for (let k = 0; k < total * 0.46; k++) map(inside[Math.floor(Math.random() * inside.length)]!, rand(-0.3, 0.3), 0.38);
  });
}


/**
 * Samples a 2D drawing into a form. Draw shapes in red; anything also drawn with green (yellow, white)
 * is a "hot" detail that glows brighter. Edges of the red mask glow more than its fill.
 */
function fromCanvas(n: number, w: number, h: number, worldWidth: number, draw: (ctx: CanvasRenderingContext2D) => void, depth = 0.6) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  draw(ctx);
  const data = ctx.getImageData(0, 0, w, h).data;
  const red = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4]!);
  const body: number[] = [];
  const edge: number[] = [];
  const hot: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 1]! > 128) hot.push(x, y);
      else if (data[i]! > 128) {
        if (red(x - 2, y) < 128 || red(x + 2, y) < 128 || red(x, y - 2) < 128 || red(x, y + 2) < 128) edge.push(x, y);
        else body.push(x, y);
      }
    }
  }
  const scale = worldWidth / w;
  return makeForm(n, (push, total) => {
    const take = (arr: number[], count: number, g: number, dz: number) => {
      if (!arr.length) return;
      for (let k = 0; k < count; k++) {
        const j = Math.floor(Math.random() * (arr.length / 2)) * 2;
        push((arr[j]! - w / 2) * scale + rand(-0.03, 0.03), -(arr[j + 1]! - h / 2) * scale + rand(-0.03, 0.03), rand(-dz, dz), g);
      }
    };
    take(edge, total * 0.3, 1.1, depth);
    take(hot, total * 0.28, 1.7, depth * 0.6);
    take(body, total * 0.3, 0.28, depth);
  });
}

const RED = "#ff0000";
const HOT = "#ffff00";

/** A padlock: security enforced where the data lives. */
export function padlock(n: number) {
  return fromCanvas(n, 300, 360, 10.5, (ctx) => {
    ctx.strokeStyle = RED;
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(84, 175);
    ctx.lineTo(84, 120);
    ctx.arc(150, 120, 66, Math.PI, 0);
    ctx.lineTo(216, 175);
    ctx.stroke();
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.roundRect(48, 160, 204, 170, 26);
    ctx.fill();
    ctx.fillStyle = HOT;
    ctx.beginPath();
    ctx.arc(150, 222, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(140, 230);
    ctx.lineTo(160, 230);
    ctx.lineTo(166, 286);
    ctx.lineTo(134, 286);
    ctx.closePath();
    ctx.fill();
    // rivets
    for (const [x, y] of [[70, 182], [230, 182], [70, 308], [230, 308]]) {
      ctx.beginPath();
      ctx.arc(x!, y!, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** An atom: three orbits around a nucleus. The component layer of the stack. */
export function atom(n: number) {
  return makeForm(n, (push) => {
    // nucleus
    for (let k = 0; k < n * 0.1; k++) {
      const r = Math.cbrt(Math.random()) * 1.3;
      const t = rand(0, Math.PI * 2);
      const p = Math.acos(rand(-1, 1));
      push(Math.sin(p) * Math.cos(t) * r, Math.cos(p) * r, Math.sin(p) * Math.sin(t) * r, 1.5);
    }
    const A = 8.4;
    const B = 3.1;
    for (let o = 0; o < 3; o++) {
      const rot = (o * Math.PI) / 3;
      const place = (t: number, spread: number, g: number) => {
        const x = Math.cos(t) * A + rand(-spread, spread);
        const y = Math.sin(t) * B + rand(-spread, spread);
        push(x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot), rand(-spread, spread) * 2, g);
      };
      // orbit ring
      for (let k = 0; k < n * 0.2; k++) place(rand(0, Math.PI * 2), 0.07, 0.75);
      // electron with a fading tail
      const e = o * 2.1 + 0.6;
      for (let k = 0; k < 1400; k++) place(e + rand(-0.06, 0.06), 0.16, 2);
      for (let k = 0; k < 1800; k++) {
        const tail = Math.random();
        place(e - tail * 0.9, 0.05, 1.6 * (1 - tail));
      }
    }
  });
}

/* ── Shared vocabulary for the systems forms: nodes, traced links and data pulses ─────────── */

type Push = (x: number, y: number, z: number, g: number) => void;
type V3 = [number, number, number];

/**
 * Glow at or above FLOW marks a particle on a data path. Its fraction says where it sits along
 * the path, and the shader runs bright pulses along those positions.
 */
export const FLOW = 4;

const dist = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const lengthOf = (pts: V3[]) => pts.reduce((sum, p, i) => (i ? sum + dist(pts[i - 1]!, p) : 0), 0);

/** Spreads `total` particles over polylines by length. With g = "flow" they carry moving pulses. */
function lines(push: Push, list: V3[][], total: number, g: number | "flow", jitter = 0.035) {
  const lens = list.map(lengthOf);
  const sum = lens.reduce((a, b) => a + b, 0) || 1;
  list.forEach((pts, li) => {
    const L = lens[li]!;
    if (L <= 0) return;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + dist(pts[i - 1]!, pts[i]!));
    const reps = Math.max(1, Math.round(L / 6));
    const seed = Math.random();
    const count = Math.round((total * L) / sum);
    for (let k = 0; k < count; k++) {
      const s = Math.random() * L;
      let lo = 0;
      let hi = cum.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid]! <= s) lo = mid;
        else hi = mid;
      }
      const a = pts[lo]!;
      const b = pts[lo + 1]!;
      const t = (s - cum[lo]!) / (cum[lo + 1]! - cum[lo]! || 1);
      const glow = g === "flow" ? FLOW + (((s / L) * reps + seed) % 1) * 0.999 : g;
      push(a[0] + (b[0] - a[0]) * t + rand(-jitter, jitter), a[1] + (b[1] - a[1]) * t + rand(-jitter, jitter), a[2] + (b[2] - a[2]) * t + rand(-jitter, jitter), glow);
    }
  });
}

const circlePts = (c: V3, rx: number, ry = rx, from = 0, to = Math.PI * 2, steps = 56): V3[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry, c[2]];
  });

const polygonPts = (c: V3, r: number, sides: number, rot = 0): V3[] =>
  Array.from({ length: sides + 1 }, (_, i) => {
    const a = rot + (i / sides) * Math.PI * 2;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]];
  });

/** Outline of a rounded rectangle centred on (cx, cy) at depth z. */
function roundRectPts(cx: number, cy: number, z: number, w: number, h: number, r: number): V3[] {
  const pts: V3[] = [];
  const corners: [number, number, number][] = [
    [cx + w / 2 - r, cy + h / 2 - r, 0],
    [cx - w / 2 + r, cy + h / 2 - r, Math.PI / 2],
    [cx - w / 2 + r, cy - h / 2 + r, Math.PI],
    [cx + w / 2 - r, cy - h / 2 + r, Math.PI * 1.5],
  ];
  for (const [x, y, a0] of corners) for (let i = 0; i <= 6; i++) {
    const a = a0 + (i / 6) * (Math.PI / 2);
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
  }
  pts.push(pts[0]!);
  return pts;
}

/** An S-shaped link that leaves and arrives horizontally, like a routed connection. */
function linkPts(a: V3, b: V3, steps = 40): V3[] {
  const mx = (a[0] + b[0]) / 2;
  const c1: V3 = [mx, a[1], a[2]];
  const c2: V3 = [mx, b[1], b[2]];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    const f = (k: 0 | 1 | 2) => u * u * u * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k];
    return [f(0), f(1), f(2)];
  });
}

/** A filled, softly falling-off disc in the drawing plane. */
function disc(push: Push, c: V3, r: number, count: number, g: number) {
  for (let k = 0; k < count; k++) {
    const a = rand(0, Math.PI * 2);
    const d = Math.sqrt(Math.random()) * r;
    push(c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, c[2] + rand(-0.04, 0.04), g);
  }
}

/** A small bright sphere: a vertex, a running instance. */
function blob(push: Push, c: V3, r: number, count: number, g: number) {
  for (let k = 0; k < count; k++) {
    const d = Math.cbrt(Math.random()) * r;
    const t = rand(0, Math.PI * 2);
    const p = Math.acos(rand(-1, 1));
    push(c[0] + Math.sin(p) * Math.cos(t) * d, c[1] + Math.cos(p) * d, c[2] + Math.sin(p) * Math.sin(t) * d, g);
  }
}

/** Fills a rectangle evenly. */
function area(push: Push, cx: number, cy: number, z: number, w: number, h: number, count: number, g: number) {
  for (let k = 0; k < count; k++) push(cx + rand(-w / 2, w / 2), cy + rand(-h / 2, h / 2), z, g);
}

/** A faint dot lattice: the blueprint every systems form is drawn on. */
function lattice(push: Push, w: number, h: number, step: number, z: number, total: number) {
  const pts: [number, number][] = [];
  for (let x = -w; x <= w + 1e-6; x += step) for (let y = -h; y <= h + 1e-6; y += step) pts.push([x, y]);
  const per = Math.max(1, Math.floor(total / pts.length));
  for (const [x, y] of pts) for (let k = 0; k < per; k++) push(x + rand(-0.05, 0.05), y + rand(-0.05, 0.05), z, 0.22);
}

/**
 * Wraps push so forms can be drawn on a floor plane: x across, y into the scene, z up.
 * `elev` is how far above the floor the viewer sits, `yaw` turns the floor.
 */
function onFloor(raw: Push, elev: number, yaw: number): Push {
  const ce = Math.cos(elev);
  const se = Math.sin(elev);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  return (x, y, h, g) => {
    const X = x * cy - y * sy;
    const Y = x * sy + y * cy;
    raw(X, Y * se + h * ce, -Y * ce + h * se, g);
  };
}

/** Services wired together: edge clients, a gateway, four services and two data stores, with traffic moving through. */
export function architecture(n: number) {
  return makeForm(n, (push) => {
    lattice(push, 9.6, 6.6, 1.2, -2.6, n * 0.05);

    const edges: V3[] = [[-8.2, 3.4, 1.4], [-8.2, 0, 1.4], [-8.2, -3.4, 1.4]];
    const gw: V3 = [-3.6, 0, 0.7];
    const svcY = [4.6, 1.55, -1.55, -4.6];
    const svc: V3[] = svcY.map((y) => [1.8, y, 0]);
    const stores: V3[] = [[7.6, 3, -0.8], [7.6, -3, -0.8]];

    const links: V3[][] = [];
    for (const e of edges) links.push(linkPts([e[0] + 0.6, e[1], e[2]], [gw[0] - 1.5, gw[1], gw[2]]));
    for (const s of svc) links.push(linkPts([gw[0] + 1.5, gw[1], gw[2]], [s[0] - 1.4, s[1], s[2]]));
    for (const [si, di] of [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]] as const) {
      const s = svc[si]!;
      const d = stores[di]!;
      links.push(linkPts([s[0] + 1.4, s[1], s[2]], [d[0] - 1.3, d[1], d[2]]));
    }
    lines(push, links, n * 0.34, "flow", 0.03);

    // Edge clients.
    for (const e of edges) {
      lines(push, [circlePts(e, 0.55)], n * 0.012, 1.2);
      disc(push, e, 0.2, n * 0.006, 1.9);
    }
    // Gateway.
    lines(push, [polygonPts(gw, 1.5, 6, Math.PI / 6)], n * 0.035, 1.3);
    lines(push, [polygonPts(gw, 0.9, 6, Math.PI / 6)], n * 0.015, 0.5);
    disc(push, gw, 0.32, n * 0.012, 1.9);
    disc(push, gw, 1.3, n * 0.01, 0.16);
    // Services, each with three running instances.
    for (const s of svc) {
      lines(push, [roundRectPts(s[0], s[1], s[2], 2.8, 1.5, 0.3)], n * 0.022, 1.1);
      area(push, s[0], s[1], s[2], 2.6, 1.3, n * 0.012, 0.16);
      for (let k = 0; k < 3; k++) disc(push, [s[0] - 0.75 + k * 0.75, s[1], s[2]], 0.15, n * 0.003, k === 1 ? 1.9 : 1.3);
    }
    // Data stores, drawn as cylinders.
    for (const d of stores) {
      const top: V3 = [d[0], d[1] + 0.9, d[2]];
      const bot: V3 = [d[0], d[1] - 0.9, d[2]];
      lines(push, [circlePts(top, 1.25, 0.42)], n * 0.014, 1.2);
      lines(push, [circlePts(d, 1.25, 0.42, Math.PI, Math.PI * 2, 28)], n * 0.007, 0.8);
      lines(push, [circlePts(bot, 1.25, 0.42, Math.PI, Math.PI * 2, 28)], n * 0.007, 0.8);
      lines(push, [[[d[0] - 1.25, top[1], d[2]], [d[0] - 1.25, bot[1], d[2]]], [[d[0] + 1.25, top[1], d[2]], [d[0] + 1.25, bot[1], d[2]]]], n * 0.006, 0.8);
      area(push, d[0], d[1], d[2], 2.3, 1.7, n * 0.008, 0.16);
    }
  });
}

/** Tables, their relationships, and one query tracing a path through the joins. */
export function databaseQuery(n: number) {
  return makeForm(n, (raw) => {
    const push = onFloor(raw, 0.95, 0.24);
    lattice(push, 10, 7.2, 1.2, -0.25, n * 0.04);

    const W = 4.2;
    const HEAD = 0.9;
    const ROW = 0.7;
    const T = 0.35;
    const tables = [
      { x: -6.4, top: 3.4, rows: 4 },
      { x: 0, top: 5.6, rows: 3 },
      { x: 0.4, top: 0.6, rows: 5 },
      { x: 6.6, top: 2.4, rows: 4 },
    ];
    const rowY = (t: number, r: number) => tables[t]!.top - HEAD - ROW / 2 - r * ROW;
    const left = (t: number) => tables[t]!.x - W / 2;
    const right = (t: number) => tables[t]!.x + W / 2;
    // Rows the query touches.
    const lit = new Set(["0:0", "1:1", "2:1", "2:3", "3:1"]);

    tables.forEach((tb, ti) => {
      const h = HEAD + tb.rows * ROW;
      const cy = tb.top - h / 2;
      lines(push, [roundRectPts(tb.x, cy, T, W, h, 0.18)], n * 0.018, 1.05);
      lines(push, [roundRectPts(tb.x, cy, 0, W, h, 0.18)], n * 0.008, 0.32);
      const posts: V3[][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => [
        [tb.x + (sx! * W) / 2, cy + (sy! * h) / 2, 0],
        [tb.x + (sx! * W) / 2, cy + (sy! * h) / 2, T],
      ]);
      lines(push, posts, n * 0.004, 0.5);
      // Header band with the table's name.
      area(push, tb.x, tb.top - HEAD / 2, T, W - 0.2, HEAD - 0.15, n * 0.012, 0.4);
      lines(push, [[[tb.x - W / 2 + 0.4, tb.top - HEAD / 2, T], [tb.x - W / 2 + 1.9, tb.top - HEAD / 2, T]]], n * 0.004, 1.6);
      // Rows: separators, a key, two column values.
      const seps: V3[][] = [];
      for (let r = 0; r < tb.rows; r++) seps.push([[tb.x - W / 2, tb.top - HEAD - r * ROW, T], [tb.x + W / 2, tb.top - HEAD - r * ROW, T]]);
      lines(push, seps, n * 0.008, 0.28);
      for (let r = 0; r < tb.rows; r++) {
        const y = rowY(ti, r);
        const on = lit.has(`${ti}:${r}`);
        if (on) area(push, tb.x, y, T, W - 0.12, ROW - 0.12, n * 0.01, 0.7);
        disc(push, [tb.x - W / 2 + 0.38, y, T], 0.12, n * 0.0015, r === 0 ? 1.9 : 1.3);
        const a = 0.8 + ((ti * 3 + r * 5) % 4) * 0.25;
        lines(push, [[[tb.x - W / 2 + 0.75, y, T], [tb.x - W / 2 + 0.75 + a, y, T]], [[tb.x + 0.4, y, T], [tb.x + 0.4 + 1.1, y, T]]], n * 0.003, on ? 1.4 : 0.45);
      }
    });

    // Foreign keys, drawn as routed elbows with a key marker where they land.
    const elbow = (ta: number, ra: number, side: "l" | "r", x: number, tb: number, rb: number, sideB: "l" | "r"): V3[] => {
      const ya = rowY(ta, ra);
      const yb = rowY(tb, rb);
      const xa = side === "r" ? right(ta) : left(ta);
      const xb = sideB === "r" ? right(tb) : left(tb);
      return [[xa, ya, T], [x, ya, T], [x, yb, T], [xb, yb, T]];
    };
    const query = [elbow(0, 0, "r", -3.2, 1, 1, "l"), elbow(1, 1, "l", -2.7, 2, 1, "l"), elbow(2, 3, "r", 3.9, 3, 1, "l")];
    const keys = [elbow(1, 2, "r", 3.1, 3, 0, "l"), elbow(0, 2, "r", -3.6, 2, 4, "l")];
    lines(push, keys, n * 0.05, 0.5);
    for (const k of keys) {
      const end = k[k.length - 1]!;
      lines(push, [circlePts([end[0] - 0.22, end[1], T], 0.14, 0.14, 0, Math.PI * 2, 16)], n * 0.0015, 1.3);
    }
    // The query enters from the left and walks the joins.
    const entry: V3 = [-9.4, rowY(0, 0), T];
    query.unshift([entry, [left(0), rowY(0, 0), T]]);
    lines(push, query, n * 0.1, "flow", 0.025);
    lines(push, [circlePts(entry, 0.42, 0.42, 0, Math.PI * 2, 24)], n * 0.01, 1.4);
    disc(push, entry, 0.16, n * 0.006, 2);
  });
}

/** A rack floor wired together, deploying up into an abstract cloud of nodes. */
export function cloudInfra(n: number) {
  return makeForm(n, (raw) => {
    const push = onFloor(raw, 0.6, 0.4);

    // Floor.
    lines(push, [roundRectPts(0, 0, 0, 13.4, 8.2, 0.5)], n * 0.02, 0.5);
    const floorDots: [number, number][] = [];
    for (let x = -6; x <= 6.01; x += 1.2) for (let y = -3.6; y <= 3.61; y += 1.2) floorDots.push([x, y]);
    const per = Math.floor((n * 0.04) / floorDots.length);
    for (const [x, y] of floorDots) for (let k = 0; k < per; k++) push(x + rand(-0.05, 0.05), y + rand(-0.05, 0.05), 0, 0.22);

    // Racks.
    const RW = 2.4;
    const RD = 1.8;
    const racks: { x: number; y: number; h: number }[] = [];
    const heights = [2.2, 3, 2.5, 2.8, 2, 3.2];
    [-1.9, 1.9].forEach((y, r) => [-4.2, 0, 4.2].forEach((x, c) => racks.push({ x, y, h: heights[r * 3 + c]! })));
    for (const rk of racks) {
      const x0 = rk.x - RW / 2;
      const x1 = rk.x + RW / 2;
      const y0 = rk.y - RD / 2;
      const y1 = rk.y + RD / 2;
      const box: V3[][] = [];
      for (const z of [0, rk.h]) box.push([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]]);
      for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) box.push([[x!, y!, 0], [x!, y!, rk.h]]);
      lines(push, box, n * 0.022, 0.85);
      // Blades on the front face, each with a status light.
      const blades: V3[][] = [];
      for (let z = 0.35; z < rk.h - 0.1; z += 0.4) blades.push([[x0 + 0.2, y0, z], [x1 - 0.55, y0, z]]);
      lines(push, blades, n * 0.012, 0.32);
      blades.forEach((b, i) => disc(push, [x1 - 0.32, y0, b[0]![2]], 0.07, n * 0.0006, i % 3 === 0 ? 2 : 1.3));
      for (let k = 0; k < n * 0.006; k++) push(rand(x0, x1), rand(y0, y1), rk.h, 0.22);
    }
    // Network on the floor between neighbouring racks.
    const net: V3[][] = [];
    for (const y of [-1.9, 1.9]) for (const x of [-4.2, 0]) net.push([[x + RW / 2, y, 0.02], [x + 4.2 - RW / 2, y, 0.02]]);
    for (const x of [-4.2, 0, 4.2]) net.push([[x, -1.9 + RD / 2, 0.02], [x, 1.9 - RD / 2, 0.02]]);
    lines(push, net, n * 0.1, "flow", 0.03);

    // The cloud: overlapping spheres, sampled on their combined surface.
    const puffs: [number, number, number, number][] = [
      [-2.7, 0, 7.2, 2.2],
      [0, 0.3, 8.1, 2.8],
      [2.8, 0, 7.1, 2.3],
      [0.4, -0.3, 6.6, 2],
    ];
    const totalArea = puffs.reduce((s, p) => s + p[3] * p[3], 0);
    let made = 0;
    for (let tries = 0; made < n * 0.15 && tries < n; tries++) {
      let pick = Math.random() * totalArea;
      const p = puffs.find((q) => (pick -= q[3] * q[3]) <= 0) ?? puffs[0]!;
      const t = rand(0, Math.PI * 2);
      const ph = Math.acos(rand(-1, 1));
      const x = p[0] + Math.sin(ph) * Math.cos(t) * p[3];
      const y = p[1] + Math.sin(ph) * Math.sin(t) * p[3];
      const z = p[2] + Math.cos(ph) * p[3];
      if (puffs.some((q) => q !== p && Math.hypot(x - q[0], y - q[1], z - q[2]) < q[3] * 0.98)) continue;
      push(x, y, z, 0.24);
      made++;
    }
    // Deployment nodes inside the cloud, meshed together.
    const nodes: V3[] = [[-2.6, 0, 7.2], [-0.9, 0, 8.6], [0.9, 0, 7], [2.7, 0, 7.4], [0.2, 0, 9.6]];
    for (const c of nodes) blob(push, c, 0.22, n * 0.006, 1.9);
    lines(push, [[nodes[0]!, nodes[1]!], [nodes[1]!, nodes[2]!], [nodes[2]!, nodes[3]!], [nodes[1]!, nodes[4]!], [nodes[0]!, nodes[2]!], [nodes[3]!, nodes[4]!]], n * 0.03, 0.45);
    // Deploys: each rack top streams up to a node.
    const deploys: V3[][] = [];
    [[0, 0], [1, 2], [2, 3], [4, 1], [5, 3]].forEach(([ri, ni]) => {
      const rk = racks[ri!]!;
      deploys.push([[rk.x, rk.y, rk.h], nodes[ni!]!]);
    });
    lines(push, deploys, n * 0.1, "flow", 0.03);
  });
}

/** Two nested icosahedra, paths running along every edge: the shape of working a problem out. */
export function geometry(n: number) {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw: V3[] = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    raw.push([0, a, b * phi], [a, b * phi, 0], [b * phi, 0, a]);
  }
  const unit = raw.map((v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l] as V3;
  });
  // Neighbouring vertices of this icosahedron sit exactly 2 apart.
  const pairs: [number, number][] = [];
  for (let i = 0; i < raw.length; i++) for (let j = i + 1; j < raw.length; j++) if (Math.abs(dist(raw[i]!, raw[j]!) - 2) < 1e-3) pairs.push([i, j]);
  const turn = (v: V3, ax: number, ay: number): V3 => {
    const y1 = v[1] * Math.cos(ax) - v[2] * Math.sin(ax);
    const z1 = v[1] * Math.sin(ax) + v[2] * Math.cos(ax);
    return [v[0] * Math.cos(ay) + z1 * Math.sin(ay), y1, -v[0] * Math.sin(ay) + z1 * Math.cos(ay)];
  };
  const R = 6.2;
  const outer = unit.map((v) => turn([v[0] * R, v[1] * R, v[2] * R], 0.32, 0));
  const inner = unit.map((v) => turn([v[0] * R * 0.42, v[1] * R * 0.42, v[2] * R * 0.42], 1.1, 0.7));

  return makeForm(n, (push) => {
    lines(push, pairs.map(([i, j]) => [outer[i]!, outer[j]!]), n * 0.36, "flow", 0.03);
    lines(push, pairs.map(([i, j]) => [inner[i]!, inner[j]!]), n * 0.12, 0.6, 0.025);
    lines(push, inner.map((v, i) => [v, outer[i]!]), n * 0.05, 0.22, 0.02);
    for (const v of outer) blob(push, v, 0.24, n * 0.005, 1.9);
    for (const v of inner) blob(push, v, 0.12, n * 0.0015, 1.6);
    blob(push, [0, 0, 0], 0.55, n * 0.02, 1.5);
    // A tilted ring around it, echoing the globe's orbits.
    for (let k = 0; k < n * 0.07; k++) {
      const t = rand(0, Math.PI * 2);
      const x = Math.cos(t) * 8.6;
      const z = Math.sin(t) * 8.6;
      push(x, z * Math.sin(0.36) + rand(-0.03, 0.03), z * Math.cos(0.36), 0.42);
    }
  });
}
