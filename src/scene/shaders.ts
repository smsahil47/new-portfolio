// GLSL for the hero structure. Heights, intro, cursor lift and flattening are all computed on the GPU,
// so the CPU only updates a handful of uniforms per frame.

const noise = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float hash31(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x),
               mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return v;
  }
`;

export const structureVertex = /* glsl */ `
  uniform float uTime;
  uniform float uIntro;
  uniform float uFlat;
  uniform vec2 uPointer;
  uniform float uPointerStrength;
  uniform float uExtent;
  uniform float uWidth;

  attribute vec3 aData; // xz position, seed

  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vHeight;
  varying float vSeed;
  varying float vGlow;
  varying float vFace;

  ${noise}

  void main() {
    vec2 p = aData.xy;
    float seed = aData.z;

    // Architectural massing: layered noise, terraced into whole storeys.
    float n = fbm(p * 0.075 + vec2(3.1, 7.7));
    float district = smoothstep(0.32, 0.78, n);
    float h = pow(district, 1.6) * 8.5;
    h += step(0.986, seed) * (3.0 + seed * 4.0) * district;      // occasional towers
    float radial = 1.0 - smoothstep(uExtent * 0.18, uExtent * 0.52, length(p));
    h *= radial;
    h = floor(h / 0.42) * 0.42 + 0.06;                            // snap to floors

    // Cursor lifts the structure locally.
    float d = distance(p, uPointer);
    float lift = exp(-d * d / 14.0) * uPointerStrength;
    h += lift * 2.6;
    vGlow = lift;

    // Intro: a sweep from the centre outwards.
    float delay = length(p) / uExtent * 0.9 + seed * 0.18;
    float grow = smoothstep(delay, delay + 0.45, uIntro * 1.45);
    grow = grow * grow * (3.0 - 2.0 * grow);
    h *= grow;

    // Flatten into a plan as the visitor scrolls on.
    h = mix(h, 0.05, uFlat);
    h = max(h, 0.04);

    vec3 pos = position;
    pos.xz *= uWidth;
    pos.y *= h;
    pos.xz += p;

    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    vNormal = normal;
    vUv = uv;
    vHeight = h;
    vSeed = seed;
    vFace = abs(normal.x) > 0.5 ? (normal.x > 0.0 ? 0.0 : 1.0) : (normal.z > 0.5 ? 2.0 : 3.0);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const structureFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFlat;
  uniform vec3 uBg;
  uniform vec3 uLow;
  uniform vec3 uHigh;
  uniform vec3 uLine;
  uniform vec3 uWarm;
  uniform vec3 uAccent;
  uniform float uFogNear;
  uniform float uFogFar;

  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vHeight;
  varying float vSeed;
  varying float vGlow;
  varying float vFace;

  float hash31(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float gridLine(float x, float w) {
    float d = min(fract(x), 1.0 - fract(x));
    return 1.0 - smoothstep(0.0, w * 1.4, d);
  }

  void main() {
    vec3 N = normalize(vNormal);
    float top = step(0.5, N.y);
    float side = 1.0 - abs(N.y);

    // Two lights: a warm key from the upper left and a cool fill from behind.
    vec3 key = normalize(vec3(-0.55, 0.78, 0.32));
    vec3 fill = normalize(vec3(0.6, 0.25, -0.75));
    float diff = max(dot(N, key), 0.0);
    float back = max(dot(N, fill), 0.0);

    float t = clamp(vHeight / 9.0, 0.0, 1.0);
    vec3 col = mix(uLow, uHigh, t * 0.85 + top * 0.15);
    col *= 0.42 + 0.58 * diff;
    col += uWarm * diff * 0.05 + vec3(0.36, 0.45, 0.62) * back * 0.07;

    // Face outlines, constant width on screen.
    vec2 fw = fwidth(vUv);
    vec2 e = smoothstep(vec2(0.0), fw * 1.3, vUv) * smoothstep(vec2(0.0), fw * 1.3, 1.0 - vUv);
    float edge = 1.0 - min(e.x, e.y);
    col = mix(col, uLine, edge * (0.42 + 0.3 * uFlat));

    // Floor lines and a few lit windows on the sides.
    float storey = vWorld.y / 0.42;
    float sw = fwidth(storey);
    col = mix(col, uLine * 0.8, gridLine(storey, sw) * side * 0.28 * (1.0 - uFlat));
    float cell = floor(vUv.x * 3.0);
    float fl = floor(storey);
    float r = hash31(vec3(vSeed * 97.0, fl, cell + vFace * 7.0));
    float lit = step(0.972, r) * step(fl + 1.0, vHeight / 0.42);
    vec2 wf = vec2(fract(vUv.x * 3.0), fract(storey));
    float win = step(0.28, wf.x) * step(wf.x, 0.72) * step(0.3, wf.y) * step(wf.y, 0.68);
    float flicker = 0.7 + 0.3 * sin(uTime * 0.6 + r * 60.0);
    col += uWarm * lit * win * side * flicker * 0.85 * (1.0 - uFlat);

    // Cursor glow on rooftops.
    col += uAccent * vGlow * (0.16 + top * 0.32);

    float depth = gl_FragCoord.z / gl_FragCoord.w;
    float fog = smoothstep(uFogNear, uFogFar, depth);
    col = mix(col, uBg, fog);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const groundVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const groundFragment = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uLine;
  uniform float uSpacing;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uFlat;
  varying vec3 vWorld;

  void main() {
    vec2 g = vWorld.xz / uSpacing + 0.5;
    vec2 fw = fwidth(g);
    vec2 d = min(fract(g), 1.0 - fract(g));
    float line = 1.0 - min(smoothstep(0.0, fw.x * 1.2, d.x), smoothstep(0.0, fw.y * 1.2, d.y));
    vec2 g8 = g / 8.0;
    vec2 fw8 = fwidth(g8);
    vec2 d8 = min(fract(g8), 1.0 - fract(g8));
    float major = 1.0 - min(smoothstep(0.0, fw8.x * 1.5, d8.x), smoothstep(0.0, fw8.y * 1.5, d8.y));
    vec3 col = uBg * 1.12;
    col = mix(col, uLine, line * 0.07 + major * (0.12 + uFlat * 0.12));
    float depth = gl_FragCoord.z / gl_FragCoord.w;
    col = mix(col, uBg, smoothstep(uFogNear, uFogFar, depth));
    gl_FragColor = vec4(col, 1.0);
  }
`;
