import { useEffect, useRef, useState } from "react";
import { finePointer, gsap, prefersReducedMotion } from "../lib/motion";

/**
 * A follower ring that accompanies (never replaces) the native cursor.
 * Elements can set data-cursor="View" to show a label, or data-cursor="link" to grow the ring.
 */
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const [enabled] = useState(() => finePointer() && !prefersReducedMotion());
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const el = ring.current!;
    const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
    let shown = false;
    let current = "";
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!shown) {
        gsap.set(el, { x: e.clientX, y: e.clientY });
        el.classList.add("is-visible");
        shown = true;
      }
      xTo(e.clientX);
      yTo(e.clientY);
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor], a, button");
      const mode = target?.dataset.cursor ?? (target ? "link" : "");
      el.dataset.mode = mode && mode !== "link" ? "label" : mode;
      const next = mode && mode !== "link" ? mode : "";
      if (next !== current) {
        current = next;
        setLabel(next);
      }
      el.dataset.tone = target?.closest<HTMLElement>("[data-tone]")?.dataset.tone ?? "";
    };
    const leave = () => {
      el.classList.remove("is-visible");
      shown = false;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={ring} className="cursor" aria-hidden="true">
      <span>{label}</span>
    </div>
  );
}
