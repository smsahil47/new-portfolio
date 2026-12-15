import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { finePointer, gsap, prefersReducedMotion, ScrollTrigger } from "./motion";

export const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Reveals descendants marked with [data-reveal] as they enter the viewport.
 * Variants: "up" (default), "fade", "mask" (clip from below), "scale".
 */
export function useReveal<T extends HTMLElement>(ref: RefObject<T | null>, deps: unknown[] = []) {
  useIsoLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (prefersReducedMotion()) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const ctx = gsap.context(() => {
      items.forEach((el) => {
        const variant = el.dataset.reveal || "up";
        const delay = Number(el.dataset.delay || 0);
        const from: gsap.TweenVars =
          variant === "fade"
            ? { autoAlpha: 0 }
            : variant === "mask"
              ? { clipPath: "inset(0 0 100% 0)", y: 24 }
              : variant === "scale"
                ? { autoAlpha: 0, scale: 0.96, y: 40 }
                : variant === "line"
                  ? { yPercent: 110 }
                  : { autoAlpha: 0, y: 36 };
        const to: gsap.TweenVars =
          variant === "mask"
            ? { clipPath: "inset(0 0 0% 0)", y: 0 }
            : variant === "line"
              ? { yPercent: 0 }
              : { autoAlpha: 1, y: 0, scale: 1 };
        gsap.fromTo(el, from, {
          ...to,
          duration: variant === "mask" ? 1.4 : variant === "line" ? 1.1 : 1,
          delay,
          ease: variant === "mask" ? "expo.out" : "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
          onComplete: () => el.classList.add("is-in"),
        });
      });
    }, root);
    return () => ctx.revert();
  }, deps);
}

/** Moves [data-parallax] children by a fraction of scroll, for layered compositions. */
export function useParallax<T extends HTMLElement>(ref: RefObject<T | null>, deps: unknown[] = []) {
  useIsoLayoutEffect(() => {
    const root = ref.current;
    // Off on phones, where the layers sit side by side and drift would push them into each other.
    if (!root || prefersReducedMotion() || window.matchMedia("(max-width: 700px)").matches) return;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax || 0.1);
        gsap.fromTo(
          el,
          { yPercent: amount * 50 },
          {
            yPercent: -amount * 50,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
    }, root);
    return () => ctx.revert();
  }, deps);
}

/** Pulls an element slightly towards the cursor. */
export function useMagnetic<T extends HTMLElement>(strength = 0.3) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || prefersReducedMotion()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength]);
  return ref;
}

/** Live clock in the given IANA time zone. */
export function useClock(timeZone: string) {
  const format = () =>
    new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(
      new Date(),
    );
  const [time, setTime] = useState(format);
  useEffect(() => {
    const id = window.setInterval(() => setTime(format()), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone]);
  return time;
}

/** Sets the document title and description for a route. */
export function useDocumentMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}

export const refreshScroll = () => ScrollTrigger.refresh();
