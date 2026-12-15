import { useRef } from "react";
import { philosophy, principles } from "../data/principles";
import { useReveal } from "../lib/hooks";

export default function Principles() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const [lead, tail] = philosophy.title;
  return (
    <section ref={ref} id="philosophy" className="principles" aria-labelledby="principles-title" tabIndex={-1}>
      <div className="principles-aside">
        <div className="principles-sticky">
          <span className="eyebrow" data-reveal="fade">
            05 — Engineering philosophy
          </span>
          <h2 id="principles-title" className="h2">
            <span className="mask">
              <span data-reveal="line">{lead}</span>
            </span>
            <span className="mask">
              <span data-reveal="line">
                <em className="alt">{tail}</em>
              </span>
            </span>
          </h2>
          <p data-reveal data-delay="0.1">
            {philosophy.intro}
          </p>
        </div>
      </div>
      <div className="principles-main">
        <ol className="principles-list">
          {principles.map((p, i) => (
            <li key={p.topic} className="principle" data-reveal>
              <span className="principle-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="principle-body">
                <span className="principle-topic">{p.topic}</span>
                <h3>{p.statement}</h3>
                <p>{p.body}</p>
                <p className="principle-practice">
                  <span className="principle-practice-label">In practice</span>
                  <span>
                    <strong>{p.practice.project}</strong> — {p.practice.detail}
                  </span>
                </p>
                <p className="principle-evidence">
                  {p.evidence.map((e) => (
                    <code key={e}>{e}</code>
                  ))}
                  <span>{p.source}</span>
                </p>
                {p.followUp && (
                  <div className="principle-followup">
                    <p>{p.followUp.text}</p>
                    <p className="principle-evidence">
                      <code>{p.followUp.evidence}</code>
                      <span>{p.followUp.source}</span>
                    </p>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="principles-close" data-reveal>
          <span className="principles-close-label">{philosophy.closingLabel}</span>
          {philosophy.closing.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
