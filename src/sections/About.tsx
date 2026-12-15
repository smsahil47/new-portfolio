import { useRef } from "react";
import { education } from "../data/experience";
import { profile } from "../data/profile";
import { ArrowUpRight, FileText } from "../components/Icons";
import { useParallax, useReveal } from "../lib/hooks";

export default function About() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  useParallax(ref);
  return (
    <section ref={ref} id="about" className="about" aria-labelledby="about-title" tabIndex={-1}>
      <div className="about-grid">
        <div className="about-portrait" data-reveal="mask">
          <div className="about-photo">
            <img src="/Photo.webp" alt="Portrait of Shaikh Mohammed Sahil" width={928} height={1019} loading="lazy" decoding="async" data-parallax="0.06" />
          </div>
          <div className="about-caption">
            <span>Fig. 02</span>
            <span>{profile.name}</span>
            <span>{profile.location}</span>
          </div>
        </div>

        <div className="about-copy">
          <span className="eyebrow" data-reveal="fade">
            02 — About
          </span>
          <h2 id="about-title" className="h2">
            <span className="mask">
              <span data-reveal="line">I learned the most</span>
            </span>
            <span className="mask">
              <span data-reveal="line">
                by shipping for <em className="alt">real</em>
              </span>
            </span>
            <span className="mask">
              <span data-reveal="line">businesses.</span>
            </span>
          </h2>
          <div className="about-text">
            <p data-reveal>
              An HVAC company. A gaming café. Hotels and homestays along the Udupi coast. A perfume brand. A business
              that needed GST billing it could trust. Each one had a person on the other end who needed it to work on
              Monday morning.
            </p>
            <p data-reveal data-delay="0.08">
              So I care about the parts users never see: data isolation, idempotent writes, policies that hold when the
              client is compromised. I care just as much about the parts they do: type, spacing, motion, the weight of a
              button under a thumb.
            </p>
          </div>
          <dl className="about-facts" data-reveal data-delay="0.12">
            <div>
              <dt>Now</dt>
              <dd>
                {profile.current.role}, {profile.current.company}
              </dd>
            </div>
            <div>
              <dt>Before</dt>
              <dd>Full Stack Software Developer, Keianza Technologies</dd>
            </div>
            <div>
              <dt>Studied</dt>
              <dd>
                B.E. Computer Science, {education.school.replace("Institute Of", "Institute of")} · 2025
              </dd>
            </div>
            <div>
              <dt>Based</dt>
              <dd>{profile.location}</dd>
            </div>
          </dl>
          <div className="about-actions" data-reveal data-delay="0.16">
            <a className="btn btn-ghost" href={profile.links.resume} target="_blank" rel="noopener noreferrer">
              <FileText size={16} /> Résumé <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
