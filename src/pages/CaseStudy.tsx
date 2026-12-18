import { useEffect, useRef } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Diagram } from "../components/Diagrams";
import { DeviceFrame } from "../components/Frames";
import FilmPlayer from "../components/FilmPlayer";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "../components/Icons";
import { getProject, projects } from "../data/projects";
import { useDocumentMeta, useParallax, useReveal } from "../lib/hooks";
import { whenSet } from "../lib/intro";
import { scrollToTarget } from "../lib/motion";
import { themeVars } from "../lib/theme";
import NotFound from "./NotFound";
import StackList from "../components/StackList";

export default function CaseStudy() {
  const { slug } = useParams();
  const { hash } = useLocation();
  const project = getProject(slug);
  const ref = useRef<HTMLElement>(null);
  useDocumentMeta(
    project ? `${project.name} — Case study · Shaikh Mohammed Sahil` : "Not found · Shaikh Mohammed Sahil",
    project ? `${project.name}: ${project.summary}` : undefined,
  );
  useReveal(ref, [slug]);
  useParallax(ref, [slug]);

  // Deep links such as /work/game-terminal#walkthrough: jump there once the intro is out of the way.
  useEffect(() => {
    if (!hash) return;
    let cancelled = false;
    whenSet("introDone").then(() => {
      if (!cancelled) requestAnimationFrame(() => scrollToTarget(hash, true));
    });
    return () => {
      cancelled = true;
    };
  }, [slug, hash]);

  if (!project) return <NotFound />;
  const i = projects.indexOf(project);
  const next = projects[(i + 1) % projects.length]!;
  const [hero, ...rest] = project.shots;

  return (
    <article ref={ref} className="case" style={themeVars(project.theme)} data-tone={project.theme.light ? "light" : "dark"} key={project.slug}>
      <header className="case-hero">
        <Link to="/#work" className="case-back" viewTransition>
          <ArrowLeft size={16} /> All work
        </Link>
        <div className="case-title">
          <span className="eyebrow" data-reveal="fade">
            Case study {project.index} — {project.kicker}
          </span>
          <h1 className="case-name">
            <span className="mask">
              <span data-reveal="line">{project.name}</span>
            </span>
          </h1>
          <p className="case-summary" data-reveal data-delay="0.1">
            {project.summary}
          </p>
          {project.film && (
            <a
              href="#walkthrough"
              className="chapter-film case-film-jump"
              data-reveal
              data-delay="0.15"
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget("#walkthrough");
              }}
            >
              <span className="chapter-film-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="12" height="12">
                  <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                </svg>
              </span>
              Watch the {project.film.duration} walkthrough
            </a>
          )}
        </div>
        <dl className="case-meta" data-reveal data-delay="0.15">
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
          <div>
            <dt>Stack</dt>
            <dd>
              <StackList items={project.stack} className="chapter-stack case-stack" />
            </dd>
          </div>
        </dl>
      </header>

      {hero ? (
        <div className="case-cover" data-reveal="scale">
          <DeviceFrame shot={hero} priority sizes="(max-width: 900px) 94vw, 84vw" />
        </div>
      ) : (
        <div className="case-cover case-cover-diagram" data-reveal="scale">
          <Diagram kind={project.diagram} />
        </div>
      )}

      <div className="case-grid">
        <section className="case-block" aria-labelledby="c-overview">
          <h2 id="c-overview" className="case-label" data-reveal="fade">
            Overview
          </h2>
          <div>
            <p className="case-lede" data-reveal>
              {project.lede}
            </p>
          </div>
        </section>

        <section className="case-block" aria-labelledby="c-problem">
          <h2 id="c-problem" className="case-label" data-reveal="fade">
            The problem
          </h2>
          <p className="case-text" data-reveal>
            {project.problem}
          </p>
        </section>

        <section className="case-block" aria-labelledby="c-approach">
          <h2 id="c-approach" className="case-label" data-reveal="fade">
            The approach
          </h2>
          <ol className="case-steps">
            {project.approach.map((a, k) => (
              <li key={a} data-reveal data-delay={String(k * 0.05)}>
                <span>{String(k + 1).padStart(2, "0")}</span>
                <p>{a}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {project.film && (
        <section id="walkthrough" className="case-film" aria-labelledby="c-film" tabIndex={-1}>
          <div className="case-film-head">
            <span className="eyebrow" data-reveal="fade">
              Walkthrough · {project.film.duration}
            </span>
            <h2 id="c-film" className="h3" data-reveal>
              {project.film.title}
            </h2>
            <p data-reveal>{project.film.caption}</p>
            <p className="case-film-note" data-reveal>
              {project.film.note}
            </p>
          </div>
          <div className="case-film-stage" data-reveal="scale">
            <FilmPlayer film={project.film} label={`${project.name} walkthrough video, ${project.film.duration}, narrated`} />
          </div>
        </section>
      )}

      <section className="case-diagram" aria-labelledby="c-arch">
        <div className="case-diagram-head">
          <span className="eyebrow" data-reveal="fade">
            Architecture
          </span>
          <h2 id="c-arch" className="h3" data-reveal>
            {project.diagramTitle}
          </h2>
          <p data-reveal>{project.diagramCaption}</p>
        </div>
        {hero && (
          <div data-reveal="scale">
            <Diagram kind={project.diagram} />
          </div>
        )}
      </section>

      <section className="case-built" aria-labelledby="c-built">
        <h2 id="c-built" className="case-label" data-reveal="fade">
          What I built
        </h2>
        <ul>
          {project.built.map((f, k) => (
            <li key={f.title} data-reveal data-delay={String((k % 3) * 0.06)}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {project.variant && (
        <section className="case-built case-variant" aria-labelledby="c-variant">
          <h2 id="c-variant" className="case-label" data-reveal="fade">
            Customised for a client
          </h2>
          <div>
            <div className="case-variant-head" data-reveal>
              <h3>{project.variant.name}</h3>
              <p className="case-variant-meta">
                <span>{project.variant.client}</span>
                <span>{project.variant.status}</span>
              </p>
              <p className="case-text">{project.variant.summary}</p>
            </div>
            <ul>
              {project.variant.points.map((f, k) => (
                <li key={f.title} data-reveal data-delay={String((k % 3) * 0.06)}>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <section className="case-gallery" aria-label="Screens">
          {rest.map((s, k) => (
            <div key={s.src} className={`case-shot case-shot-${s.device}`} data-reveal="scale" data-delay={String((k % 2) * 0.08)}>
              <DeviceFrame shot={s} sizes={s.device === "phone" ? "(max-width: 900px) 60vw, 22vw" : "(max-width: 900px) 94vw, 70vw"} />
            </div>
          ))}
        </section>
      )}

      <section className="case-notes" aria-labelledby="c-notes">
        <h2 id="c-notes" className="case-label" data-reveal="fade">
          Honest notes
        </h2>
        <ul>
          {project.notes.map((n) => (
            <li key={n} data-reveal>
              {n}
            </li>
          ))}
          {project.dataNote && <li data-reveal>{project.dataNote}</li>}
        </ul>
        {project.links && (
          <ul className="case-links">
            {project.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label} <ArrowUpRight size={14} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link to={`/work/${next.slug}`} className="case-next" viewTransition data-cursor="Next">
        <span className="eyebrow">Next case study — {next.index}</span>
        <span className="case-next-name">
          {next.name} <ArrowRight size={40} />
        </span>
        <span className="case-next-kicker">{next.kicker}</span>
      </Link>
    </article>
  );
}
