import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { profile } from "../data/profile";
import { useMagnetic } from "../lib/hooks";
import { lockScroll } from "../lib/motion";
import { GitHub, LinkedIn } from "./Icons";
import LogoMark from "./LogoMark";
import SectionLink from "./SectionLink";
import { sections as links } from "../data/sections";


export default function Nav() {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState<"dark" | "light">("dark");
  const { pathname } = useLocation();
  const cta = useMagnetic<HTMLAnchorElement>(0.25);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    // Read the tone of whatever sits under the bar, so it stays legible on light sections.
    const sampleTone = () => {
      const under = document.elementsFromPoint(window.innerWidth / 2, 36).find((el) => !el.closest(".nav"));
      const t = under?.closest<HTMLElement>("[data-tone]")?.dataset.tone === "light" ? "light" : "dark";
      setTone(t);
    };
    const toneTimer = window.setInterval(sampleTone, 600);
    sampleTone();
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setScrolled(y > 40);
        sampleTone();
        setHidden(y > 240 && y > last + 2);
        if (y < last - 2) setHidden(false);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearInterval(toneTimer);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    lockScroll(open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={`nav ${hidden && !open ? "is-hidden" : ""} ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`} data-nav-tone={open ? "dark" : tone}>
      <div className="nav-inner">
        <Link to="/" className="nav-mark" aria-label={`${profile.name}, home`}>
          <LogoMark className="nav-logo" />
          <span className="nav-name">{profile.name}</span>
        </Link>

        <nav aria-label="Primary" className="nav-links">
          <ol>
            {links.map((l) => (
              <li key={l.id}>
                <SectionLink to={l.id}>
                  <span className="nav-num">{l.num}</span>
                  {l.label}
                </SectionLink>
              </li>
            ))}
          </ol>
        </nav>

        <div className="nav-right">
          <span className="nav-status">
            <i aria-hidden="true" />
            {profile.availability}
          </span>
          <a ref={cta} href={`mailto:${profile.email}`} className="nav-cta">
            Let&apos;s talk
          </a>
          <button
            ref={menuButton}
            type="button"
            className="nav-burger"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="menu" hidden={!open}>
        <nav aria-label="Mobile">
          <ol>
            {links.map((l, i) => (
              <li key={l.id} style={{ transitionDelay: `${0.06 * i + 0.1}s` }}>
                <SectionLink to={l.id} onNavigate={() => setOpen(false)}>
                  <span className="nav-num">{l.num}</span>
                  {l.label}
                </SectionLink>
              </li>
            ))}
          </ol>
        </nav>
        <div className="menu-foot">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <div>
            <a href={profile.links.github} target="_blank" rel="noopener noreferrer">
              <GitHub size={16} /> GitHub
            </a>
            <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">
              <LinkedIn size={16} /> LinkedIn
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
