import { useEffect, useRef, useState, type PointerEvent } from "react";
import Archive from "../components/Archive";
import { Link } from "react-router-dom";
import { Diagram } from "../components/Diagrams";
import { DeviceFrame } from "../components/Frames";
import { FilmDialog, FilmTeaser } from "../components/FilmTeaser";
import { ArrowRight, ArrowUpRight } from "../components/Icons";
import StackList from "../components/StackList";
import { moreWork, projects, type Project, type Theme } from "../data/projects";
import { useParallax, useReveal } from "../lib/hooks";
import { themeVars } from "../lib/theme";
import { finePointer, gsap, prefersReducedMotion, ScrollTrigger } from "../lib/motion";

const intro: Theme = {
  bg: "#0a0e1a",
  surface: "#121828",
  ink: "#ece6da",
  muted: "#9aa0ad",
  accent: "#8db3ff",
  line: "rgba(236,230,218,.12)",
};

function Composition({ project, onFilm }: { project: Project; onFilm: () => void }) {
  const [a, b, shotC] = project.shots;
  // With a walkthrough video, its preview takes the phone's place in the composition.
  const c = project.film ? undefined : shotC;
  if (!a) {
    return (
      <div className="compose compose-diagram" data-reveal="scale">
        <Diagram kind={project.diagram} />
      </div>
    );
  }
  const composition = (
    <Link to={`/work/${project.slug}`} className={`compose compose-${project.slug}`} data-cursor="View case" aria-label={`${project.name} case study`} tabIndex={-1}>
      <div className="layer layer-a" data-parallax="0.04" data-reveal="scale">
        <DeviceFrame shot={a} sizes="(max-width: 900px) 92vw, 62vw" />
      </div>
      {b && (
        <div className="layer layer-b" data-parallax="0.16" data-reveal="scale" data-delay="0.12">
          <DeviceFrame shot={b} sizes="(max-width: 900px) 50vw, 30vw" />
        </div>
      )}
      {c && (
        <div className="layer layer-c" data-parallax="0.3" data-reveal="scale" data-delay="0.22">
          <DeviceFrame shot={c} sizes="(max-width: 900px) 34vw, 14vw" />
        </div>
      )}
    </Link>
  );
  if (!project.film) return composition;
  return (
    <div className="compose-film-wrap">
      {composition}
      <div className="film-teaser-slot" data-reveal="scale" data-delay="0.22">
        <FilmTeaser film={project.film} name={project.name} onOpen={onFilm} />
      </div>
    </div>
  );
}

function Chapter({ project }: { project: Project }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  useParallax(ref);
  const [filmOpen, setFilmOpen] = useState(false);
  return (
    <article ref={ref} className={`chapter chapter-${project.slug}`} data-theme-light={project.theme.light ? "" : undefined} data-tone={project.theme.light ? "light" : "dark"} aria-labelledby={`ch-${project.slug}`}>
      <header className="chapter-head">
        <span className="chapter-index" data-reveal="fade">
          {project.index}
        </span>
        <div className="chapter-title">
          <span className="chapter-kicker" data-reveal="fade">
            {project.kicker}
          </span>
          <h3 id={`ch-${project.slug}`} className="chapter-name">
            <span className="mask">
              <span data-reveal="line">{project.name}</span>
            </span>
          </h3>
        </div>
        <dl className="chapter-meta" data-reveal="fade" data-delay="0.1">
          <div>
            <dt>Year</dt>
            <dd>{project.year}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{project.role}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{project.status}</dd>
          </div>
        </dl>
      </header>

      <Composition project={project} onFilm={() => setFilmOpen(true)} />
      {project.film && filmOpen && <FilmDialog film={project.film} name={project.name} onClose={() => setFilmOpen(false)} />}

      <div className="chapter-body">
        <div className="chapter-intro">
          <p className="chapter-lede" data-reveal>
            {project.summary}
          </p>
          {project.variant && (
            <p className="chapter-variant" data-reveal>
              Also customised as <strong>{project.variant.name}</strong> for {project.variant.client.charAt(0).toLowerCase() + project.variant.client.slice(1)}.{" "}
              <span>{project.variant.status}</span>
            </p>
          )}
        </div>
        <ul className="chapter-facts">
          {project.facts.map((f, i) => (
            <li key={f.label} data-reveal data-delay={String(0.08 * i)}>
              <strong>{f.value}</strong>
              <span>{f.label}</span>
            </li>
          ))}
        </ul>
        <div className="chapter-foot" data-reveal>
          <StackList items={project.stack.slice(0, 7)} />
          <div className="chapter-links">
            {project.film && (
              <button type="button" className="chapter-film" onClick={() => setFilmOpen(true)}>
                <span className="chapter-film-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="12" height="12">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                  </svg>
                </span>
                Watch the {project.film.duration} walkthrough
              </button>
            )}
            <Link to={`/work/${project.slug}`} className="link-arrow" viewTransition>
              Read the case study <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function MoreWork() {
  const ref = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [hoverable] = useState(() => finePointer() && !prefersReducedMotion());
  useReveal(ref);

  useEffect(() => {
    if (!hoverable || !preview.current) return;
    gsap.set(preview.current, { xPercent: -50, yPercent: -50 });
  }, [hoverable]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!hoverable || !preview.current) return;
    gsap.to(preview.current, { x: e.clientX, y: e.clientY, duration: 0.6, ease: "power3.out" });
  };

  return (
    <div ref={ref} className="more" onPointerMove={move} onPointerLeave={() => setActive(null)}>
      <div className="more-head" data-reveal>
        <h3>More websites</h3>
        <p>Built at One Directory and on my own, 2025–2026.</p>
      </div>
      <ul className="more-list">
        {moreWork.map((w, i) => {
          const Row = (
            <>
              <span className="more-name">
                {w.name}
                <span className={`more-origin${w.origin === "Personal" ? " is-personal" : ""}`}>{w.origin}</span>
              </span>
              <span className="more-kind">{w.kind}</span>
              <span className="more-stack">{w.stack}</span>
              <span className="more-year">{w.year}</span>
              <span className="more-go" aria-hidden="true">
                {w.href ? <ArrowUpRight size={18} /> : null}
              </span>
            </>
          );
          return (
            <li key={w.name} data-reveal data-delay={String(i * 0.06)} onPointerEnter={() => setActive(i)} className={active === i ? "is-active" : ""}>
              {w.href ? (
                <a href={w.href} target="_blank" rel="noopener noreferrer" className="more-row" aria-label={`${w.name}, ${w.kind} (opens in a new tab)`}>
                  {Row}
                </a>
              ) : (
                <div className="more-row" tabIndex={0}>
                  {Row}
                </div>
              )}
              <p className="more-note">{w.note}</p>
              {w.image && (
                <img className="more-thumb" src={w.image.mobile ?? w.image.src} alt="" width={w.image.w} height={w.image.h} loading="lazy" decoding="async" />
              )}
            </li>
          );
        })}
      </ul>
      {hoverable && (
        <div ref={preview} className={`more-preview ${active !== null ? "is-on" : ""}`} aria-hidden="true">
          {moreWork.map((w, i) =>
            w.image ? <img key={w.name} src={w.image.src} alt="" className={active === i ? "is-on" : ""} loading="lazy" decoding="async" /> : null,
          )}
        </div>
      )}
    </div>
  );
}

export default function Work() {
  const ref = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  useReveal(headRef);

  // The section's palette follows whichever project is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    const apply = (t: Theme) => {
      const vars = themeVars(t) as Record<string, string>;
      if (reduced) Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
      else gsap.to(el, { ...vars, duration: 0.9, ease: "power2.out", overwrite: true });
      el.dataset.tone = t.light ? "light" : "dark";
    };
    const triggers = projects.map((p) => {
      const chapter = el.querySelector(`.chapter-${p.slug}`);
      return ScrollTrigger.create({
        trigger: chapter,
        start: "top 55%",
        end: "bottom 55%",
        onEnter: () => apply(p.theme),
        onEnterBack: () => apply(p.theme),
      });
    });
    const head = ScrollTrigger.create({
      trigger: el.querySelector(".work-head"),
      start: "top 55%",
      end: "bottom 55%",
      onEnterBack: () => apply(intro),
    });
    const tail = ScrollTrigger.create({
      trigger: el.querySelector(".more"),
      start: "top 60%",
      onEnter: () => apply(intro),
      onLeaveBack: () => {
        const last = projects[projects.length - 1];
        if (last) apply(last.theme);
      },
    });
    return () => {
      triggers.forEach((t) => t.kill());
      head.kill();
      tail.kill();
    };
  }, []);

  return (
    <section ref={ref} id="work" className="work" style={themeVars(intro)} data-tone="dark" aria-labelledby="work-title" tabIndex={-1}>
      <div ref={headRef} className="work-head">
        <span className="eyebrow" data-reveal="fade">
          02 — Selected work
        </span>
        <h2 id="work-title" className="display">
          <span className="mask">
            <span data-reveal="line">Client work.</span>
          </span>
          <span className="mask">
            <span data-reveal="line" className="alt">
              Real constraints.
            </span>
          </span>
        </h2>
        <p className="work-intro" data-reveal data-delay="0.15">
          Freelance builds for real clients: a GST billing SaaS, a café&apos;s operations system, a perfume storefront and
          an HVAC company site. Real screens, the decisions behind them, and a plain note on what isn&apos;t finished.
        </p>
        <ol className="work-toc" data-reveal data-delay="0.2">
          {projects.map((p) => (
            <li key={p.slug}>
              <Link to={`/work/${p.slug}`} viewTransition>
                <span>{p.index}</span>
                {p.name}
                {p.film && (
                  <em className="work-toc-video">
                    <i aria-hidden="true" /> Video
                  </em>
                )}
              </Link>
            </li>
          ))}
        </ol>
      </div>
      {projects.map((p) => (
        <Chapter key={p.slug} project={p} />
      ))}
      <MoreWork />
      <Archive />
    </section>
  );
}
