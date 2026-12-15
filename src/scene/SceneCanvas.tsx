import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { detectSceneTier, type SceneTier } from "../lib/webgl";
import type { Structure } from "./Structure";

export interface SceneHandle {
  setFlat: (value: number) => void;
}

interface Props {
  reducedMotion: boolean;
  onInfo?: (info: { columns: number; drawCalls: number } | null) => void;
  onReady?: () => void;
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

const SceneCanvas = forwardRef<SceneHandle, Props>(function SceneCanvas({ reducedMotion, onInfo, onReady }, ref) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const structure = useRef<Structure | null>(null);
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
    const onVisibility = () => structure.current?.setVisible(document.visibilityState === "visible" && inView);
    let inView = true;

    import("./Structure")
      .then(({ Structure }) => {
        if (disposed) return;
        const s = new Structure({
          canvas: el,
          reducedMotion,
          tier: tier === "high" ? "high" : "low",
          onReady: (info) => onInfo?.(info),
          onContextLost: () => setFailed(true),
        });
        structure.current = s;
        const r = box.getBoundingClientRect();
        s.resize(r.width, r.height);
        s.setFlat(pendingFlat.current);
        s.start();
        requestAnimationFrame(() => {
          if (disposed) return;
          setShown(true);
          onReady?.();
        });

        ro = new ResizeObserver(([entry]) => {
          if (entry) s.resize(entry.contentRect.width, entry.contentRect.height);
        });
        ro.observe(box);
        observer = new IntersectionObserver(([entry]) => {
          inView = entry?.isIntersecting ?? true;
          s.setVisible(inView && document.visibilityState === "visible");
        });
        observer.observe(box);
        window.addEventListener("pointermove", onPointer, { passive: true });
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
