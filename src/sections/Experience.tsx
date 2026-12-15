import { useRef } from "react";
import Certifications from "../components/Certifications";
import { education, roles } from "../data/experience";
import { useReveal } from "../lib/hooks";

export default function Experience() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  return (
    <section ref={ref} id="experience" className="experience" aria-labelledby="experience-title" tabIndex={-1}>
      <div className="experience-head">
        <span className="eyebrow" data-reveal="fade">
          04 — Experience
        </span>
        <h2 id="experience-title" className="h2">
          <span className="mask">
            <span data-reveal="line">Where I&apos;ve</span>
          </span>
          <span className="mask">
            <span data-reveal="line">
              <em className="alt">been building.</em>
            </span>
          </span>
        </h2>
      </div>

      <ol className="timeline">
        {roles.map((r, i) => (
          <li key={r.company} className={`role ${r.current ? "is-current" : ""}`} data-reveal data-delay={String(i * 0.08)}>
            <div className="role-period">
              <span className="role-year">{r.start}</span>
              <span>{r.period}</span>
            </div>
            <div className="role-main">
              <h3>
                {r.company}
                {r.current && <span className="role-now">Now</span>}
              </h3>
              <p className="role-title">
                {r.title} · {r.place}
              </p>
            </div>
            <ul className="role-points">
              {r.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </li>
        ))}
        <li className="role role-edu" data-reveal data-delay="0.16">
          <div className="role-period">
            <span className="role-year">2021</span>
            <span>{education.period}</span>
          </div>
          <div className="role-main">
            <h3>{education.school.replace("Institute Of", "Institute of")}</h3>
            <p className="role-title">
              {education.degree} · {education.place}
            </p>
          </div>
          <ul className="role-points">
            {education.extras.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </li>
      </ol>

      <Certifications />
    </section>
  );
}
