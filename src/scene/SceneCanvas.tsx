import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { detectSceneTier, type SceneTier } from "../lib/webgl";
import { isCompactLayout } from "./layout";
import type { FocusArea, HeroScene, SceneInfo } from "./types";

/** Which hero scene to show. `?scene=classic` brings back the earlier column field. */
const loadScene = () =>
  new URLSearchParams(window.location.search).get("scene") === "classic"
    ? import("./Structure").then((m) => m.Structure)
    : import("./Swarm").then((m) => m.Swarm);

export interface SceneHandle {
  setFlat: (value: number) => void;
}

interface Props {
  reducedMotion: boolean;
  onInfo?: (info: SceneInfo | null) => void;
  onReady?: () => void;
  onStatus?: (status: string) => void;
}

/**
 * The empty part of the hero, relative to the scene box: between the meta row and the headline on
 * narrow screens, and to the right of the headline's actual text on wide ones.
 */
function measureFocus(box: HTMLElement): FocusArea | null {
  const hero = box.closest(".hero");
  const meta = hero?.querySelector(".hero-meta");
  const title = hero?.querySelector(".hero-title");
  const actions = hero?.querySelector(".hero-actions");
  const inner = hero?.querySelector(".hero-inner");
  if (!hero || !meta || !title || !actions || !inner) return null;
  const b = box.getBoundingClientRect();
  const m = meta.getBoundingClientRect();
  const t = title.getBoundingClientRect();
  const a = actions.getBoundingClientRect();
  // The content column: the inner box minus its side padding.
  const box2 = inner.getBoundingClientRect();
  const pad = getComputedStyle(inner);
  const c = { left: box2.left + parseFloat(pad.paddingLeft), right: box2.right - parseFloat(pad.paddingRight) };
  const compact = isCompactLayout(b.width, b.height);
  if (compact) {
    const top = m.bottom + 16 - b.top;
    const free = t.top - 16 - b.top;
    // Very short screens leave almost no room above the headline: let the form sit behind it, dimmed.
    const behind = free - top < b.height * 0.3;
    return { left: c.left - b.left, right: c.right - b.left, top, bottom: behind ? top + b.height * 0.3 : free, behind };
  }
  // The title box spans the column; the text inside it is what the form must clear.
  const range = document.createRange();
  const lines = [...hero.querySelectorAll(".hero-line")].map((line) => {
    range.selectNodeContents(line);
    return range.getBoundingClientRect();
  });
  const first = lines[0];
  const second = lines[1];
  const textRight = Math.max(c.left, ...lines.map((r) => r.right));
  // The free band: below the meta row, above the buttons.
  const bandTop = m.bottom + 24 - b.top;
  const bandBottom = a.top - 28 - b.top;
  if (first && second && bandBottom - bandTop > 260) {
    // The shape's own size: about a third of the page, within what the band allows. (The scene fits the
    // shape to ~80% of the box it is given, so ask for a box that much bigger.)
    const shapeW = Math.min(520, b.width * 0.285, (bandBottom - bandTop) * 0.9);
    const boxW = shapeW / 0.8;
    const boxH = (shapeW * 11) / 13 / 0.8;
    // Three-quarters of the way across, centred in the band, and never closer than a small gap to the end of
    // the second headline line.
    const colRight = c.right - b.left;
    const wanted = b.width * 0.74;
    const nearest = second.right - b.left + 24 + shapeW / 2;
    const cx = Math.min(Math.max(wanted, nearest), colRight - shapeW * 0.58);
    const cy = (bandTop + bandBottom) / 2 - 8;
    return { left: cx - boxW / 2, right: cx + boxW / 2, top: cy - boxH / 2, bottom: cy + boxH / 2 };
  }
  return {
    left: textRight + 32 - b.left,
    right: c.right - b.left,
    top: bandTop,
    bottom: Math.min(a.top, t.bottom) + (a.top > t.bottom ? -24 : 0) - b.top,
  };
}

/** Static drawing used when WebGL is unavailable, on Save-Data, or on very weak phones. */
function Fallback() {
  const cols = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg className="scene-fallback" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fb-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0e1a" stopOpacity="0" />
          <stop offset="1" stopColor="#0a0e1a" />
        </linearGradient>
      </defs>
      <g stroke="rgba(185,191,204,.14)" strokeWidth="1">
        {Array.from({ length: 30 }, (_, i) => (
          <line key={`h${i}`} x1="0" x2="800" y1={i * 20} y2={i * 20} />
        ))}
        {Array.from({ length: 40 }, (_, i) => (
          <line key={`v${i}`} y1="0" y2="600" x1={i * 20} x2={i * 20} />
        ))}
      </g>
      <g fill="#151c2e" stroke="rgba(185,191,204,.45)">
        {cols.map((i) => {
          const h = 60 + ((i * 53) % 170);
          return <rect key={i} x={380 + i * 28} y={420 - h} width="20" height={h} />;
        })}
      </g>
      <rect x="0" y="0" width="800" height="600" fill="url(#fb-fade)" />
    </svg>
  );
}

const SceneCanvas = forwardRef<SceneHandle, Props>(function SceneCanvas({ reducedMotion, onInfo, onReady, onStatus }, ref) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const structure = useRef<HeroScene | null>(null);
  const pendingFlat = useRef(0);
  const [tier] = useState<SceneTier>(() => detectSceneTier());
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);

  useImperativeHandle(ref, () => ({
    setFlat: (v: number) => {
      pendingFlat.current = v;
      structure.current?.setFlat(v);
    },
  }));

  useEffect(() => {
    if (tier === "none" || failed) {
      onInfo?.(null);
      onReady?.();
      return;
    }
    let disposed = false;
    let observer: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;
    const el = canvas.current!;
    const box = wrap.current!;

    const onPointer = (e: PointerEvent) => structure.current?.setPointer(e.clientX, e.clientY, box.getBoundingClientRect());
    const onDown = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) structure.current?.burst?.(e.clientX, e.clientY, r);
    };
    const onVisibility = () => structure.current?.setVisible(document.visibilityState === "visible" && inView);
    let inView = true;

    loadScene()
      .then((SceneClass) => {
        if (disposed) return;
        const s: HeroScene = new SceneClass({
          canvas: el,
          reducedMotion,
          tier: tier === "high" ? "high" : "low",
          onReady: (info) => onInfo?.(info),
          onStatus: (status) => onStatus?.(status),
          onContextLost: () => setFailed(true),
        });
        structure.current = s;
        const r = box.getBoundingClientRect();
        s.resize(r.width, r.height);
        const refocus = () => {
          const area = measureFocus(box);
          if (area && !disposed) s.setFocus?.(area);
        };
        refocus();
        // Webfonts and the headline's entrance can move the text after the first measure.
        void document.fonts?.ready.then(refocus);
        window.setTimeout(refocus, 1600);
        s.setFlat(pendingFlat.current);
        s.start();
        requestAnimationFrame(() => {
          if (disposed) return;
          setShown(true);
          onReady?.();
        });

        ro = new ResizeObserver(([entry]) => {
          if (entry) s.resize(entry.contentRect.width, entry.contentRect.height);
          refocus();
        });
        ro.observe(box);
        observer = new IntersectionObserver(([entry]) => {
          inView = entry?.isIntersecting ?? true;
          s.setVisible(inView && document.visibilityState === "visible");
        });
        observer.observe(box);
        window.addEventListener("pointermove", onPointer, { passive: true });
        window.addEventListener("pointerdown", onDown, { passive: true });
        document.addEventListener("visibilitychange", onVisibility);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    return () => {
      disposed = true;
      observer?.disconnect();
      ro?.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisibility);
      structure.current?.dispose();
      structure.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, failed, reducedMotion]);

  const useFallback = tier === "none" || failed;
  return (
    <div ref={wrap} className={`scene ${shown || useFallback ? "is-shown" : ""}`} aria-hidden="true">
      {useFallback ? <Fallback /> : <canvas ref={canvas} />}
    </div>
  );
});

export default SceneCanvas;
