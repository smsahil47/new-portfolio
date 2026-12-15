import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { profile } from "../data/profile";
import { ArrowDown, ArrowUpRight, GitHub, LinkedIn } from "../components/Icons";
import SectionLink from "../components/SectionLink";
import { useClock, useIsoLayoutEffect } from "../lib/hooks";
import Magnetic from "../components/Magnetic";
import { signal, useSignal } from "../lib/intro";
import { gsap, ScrollTrigger, useReducedMotion } from "../lib/motion";
import type { SceneHandle } from "../scene/SceneCanvas";
import type { SceneInfo } from "../scene/types";

const SceneCanvas = lazy(() => import("../scene/SceneCanvas"));

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const scene = useRef<SceneHandle>(null);
  const reduced = useReducedMotion();
  const introDone = useSignal("introDone");
  const time = useClock(profile.timezone);
  const [info, setInfo] = useState<SceneInfo | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  // Staged entrance once the loader has lifted.
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      if (!introDone) {
        gsap.set(".hero-line > span", { yPercent: 110 });
        gsap.set(".hero-fade", { autoAlpha: 0, y: 18 });
        return;
      }
      if (reduced) {
        gsap.set(".hero-line > span", { yPercent: 0 });
        gsap.set(".hero-fade", { autoAlpha: 1, y: 0 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.to(".hero-line > span", { yPercent: 0, duration: 1.4, stagger: 0.09 }, 0.05);
      tl.to(".hero-fade", { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.06, ease: "power3.out" }, 0.45);
    }, el);
    return () => ctx.revert();
  }, [introDone, reduced]);

  // Scroll: the structure flattens into a plan and the copy drifts away.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => {
        scene.current?.setFlat(reduced ? 0 : self.progress * 1.25);
        if (!reduced) el.style.setProperty("--hero-p", self.progress.toFixed(4));
      },
    });
    return () => st.kill();
  }, [reduced]);

  return (
    <section ref={root} className="hero" id="top" aria-labelledby="hero-title">
      <Suspense fallback={null}>
        <SceneCanvas ref={scene} reducedMotion={reduced} onInfo={setInfo} onReady={() => signal("sceneReady")} onStatus={setStatus} />
      </Suspense>
      <div className="hero-veil" aria-hidden="true" />

      <div className="hero-inner">
        <div className="hero-meta hero-fade">
          <span>{profile.role}</span>
          <span className="hide-sm">{profile.location}</span>
          <span className="hero-status">
            <i aria-hidden="true" />
            {profile.availability}
          </span>
        </div>

        <h1 className="hero-title" id="hero-title">
          {/* The nav shows the name; the heading still carries it for search and screen readers. */}
          <span className="sr-only">{profile.name}: </span>
          <span className="hero-line">
            <span>I build the</span>
          </span>
          <span className="hero-line alt">
            <span>whole picture.</span>
          </span>
        </h1>

        <div className="hero-bottom">
          <p className="hero-intro hero-fade">
            From architecture and backend systems to the final user experience. Currently a{" "}
            {profile.current.role.toLowerCase()} at {profile.current.company}.
          </p>
          <div className="hero-actions hero-fade">
            <Magnetic>
              <SectionLink to="work" className="btn btn-solid">
                Explore work <ArrowDown size={16} />
              </SectionLink>
            </Magnetic>
            <Magnetic strength={0.2}>
              <SectionLink to="contact" className="btn btn-ghost">
                Contact
              </SectionLink>
            </Magnetic>
            <div className="hero-social">
              <a href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)">
                <GitHub size={18} />
              </a>
              <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">
                <LinkedIn size={18} />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="hero-hud hero-fade" aria-hidden="true">
        <span>{profile.place}</span>
        <span>
          <time>{time}</time>
        </span>
        <span className="hide-sm">
          {info ? `fig. 01 — ${info.count.toLocaleString("en-US")} ${info.unit} · ${info.drawCalls} draw call${info.drawCalls === 1 ? "" : "s"}${status ? ` · rendering ${status}` : ""} · move, click` : "fig. 01 — plan drawing"}
        </span>
        <span className="hero-scroll">
          Scroll <ArrowUpRight size={12} style={{ transform: "rotate(135deg)" }} />
        </span>
      </div>
    </section>
  );
}
