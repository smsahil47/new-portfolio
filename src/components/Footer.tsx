import { Link } from "react-router-dom";
import LogoMark from "./LogoMark";
import { profile } from "../data/profile";
import { projects } from "../data/projects";
import { sections } from "../data/sections";
import { useClock } from "../lib/hooks";
import { scrollToTarget } from "../lib/motion";
import { ArrowUpRight } from "./Icons";
import SectionLink from "./SectionLink";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function Footer() {
  const time = useClock(profile.timezone);
  return (
    <footer className="footer" data-tone="dark">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-intro">
            <LogoMark className="footer-logo" />
            <p className="footer-name">{profile.name}</p>
            <p className="footer-about">
              {profile.role}. Architecture, backend systems and the user experience, built as one piece.
            </p>
            <p className="footer-status">
              <i aria-hidden="true" />
              {profile.availability}
            </p>
          </div>

          <nav className="footer-col" aria-label="Sections">
            <span className="label">Index</span>
            <ul>
              {sections.map((s) => (
                <li key={s.id}>
                  <SectionLink to={s.id}>
                    <span className="footer-num">{s.num}</span>
                    {s.label}
                  </SectionLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Case studies">
            <span className="label">Case studies</span>
            <ul>
              {projects.map((p) => (
                <li key={p.slug}>
                  <Link to={`/work/${p.slug}`} viewTransition>
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer-col">
            <span className="label">Connect</span>
            <ul>
              <li>
                <a href={`mailto:${profile.email}`}>Email</a>
              </li>
              <li>
                <a href={profile.links.github} {...external}>
                  GitHub <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a href={profile.links.linkedin} {...external}>
                  LinkedIn <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <a href={profile.links.resume} {...external}>
                  Résumé <ArrowUpRight size={13} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p className="footer-build">
          <span>v{__APP_VERSION__}</span>
          <span>React · TypeScript · three.js · GSAP</span>
          <span>Set in Geist</span>
        </p>

        <div className="footer-meta">
          <span>
            © {new Date().getFullYear()} {profile.name}
          </span>
          <span>{profile.location}</span>
          <span>
            IST <time>{time}</time>
          </span>
          <button type="button" className="footer-top" onClick={() => scrollToTarget(0)}>
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
