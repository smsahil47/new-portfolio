import { useRef, useState, type KeyboardEvent } from "react";
import TechLogo, { Monogram } from "../components/TechLogo";
import { layers, type LayerId, type Skill } from "../data/expertise";
import { useReveal } from "../lib/hooks";

// A layer's distinct marks, for the strip printed on its plate.
const plateLogos = (skills: Skill[]) => [...new Set(skills.flatMap((s) => s.logos ?? []))].slice(0, 6);

function SkillMark({ skill }: { skill: Skill }) {
  const [first, second] = skill.logos ?? [];
  return (
    <span className={`skill-mark ${second ? "is-pair" : ""}`}>
      {first ? <TechLogo name={first} size={22} /> : <Monogram text={skill.mark ?? skill.name.slice(0, 2)} />}
      {second && <TechLogo name={second} size={22} />}
    </span>
  );
}

export default function Expertise() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState<LayerId>("data");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useReveal(ref);
  const current = layers.find((l) => l.id === active) ?? layers[0]!;

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + layers.length) % layers.length;
    setActive(layers[next]!.id);
    tabs.current[next]?.focus();
  };

  return (
    <section ref={ref} id="expertise" className="expertise" aria-labelledby="expertise-title" tabIndex={-1}>
      <div className="expertise-head">
        <span className="eyebrow" data-reveal="fade">
          03 — Engineering expertise
        </span>
        <h2 id="expertise-title" className="h2">
          <span className="mask">
            <span data-reveal="line">A system, read</span>
          </span>
          <span className="mask">
            <span data-reveal="line">
              <em className="alt">layer by layer.</em>
            </span>
          </span>
        </h2>
        <p data-reveal data-delay="0.1">
          Each layer of a running product, the tools I use there, and where I&apos;ve actually used them.
        </p>
      </div>

      <div className="stack-wrap">
        <div className="stack" role="tablist" aria-label="Expertise layers" aria-orientation="vertical">
          {layers.map((l, i) => (
            <button
              key={l.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${l.id}`}
              aria-selected={l.id === active}
              aria-controls="layer-panel"
              tabIndex={l.id === active ? 0 : -1}
              className={`plate plate-${l.id} ${l.id === active ? "is-active" : ""}`}
              style={{ ["--i" as string]: i }}
              onClick={() => setActive(l.id)}
              onMouseEnter={() => setActive(l.id)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className="plate-face">
                <span className="plate-index">{l.index}</span>
                <span className="plate-title">{l.title}</span>
                <span className="plate-logos" aria-hidden="true">
                  {plateLogos(l.skills).map((k) => (
                    <TechLogo key={k} name={k} size={17} tone={l.id === active ? "brand" : "mono"} />
                  ))}
                </span>
                <span className="plate-count">{l.skills.length}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="layer-panel" id="layer-panel" role="tabpanel" aria-labelledby={`tab-${current.id}`} key={current.id}>
          <div className="layer-panel-head">
            <span className="plate-index">{current.index}</span>
            <h3>{current.title}</h3>
            <p>{current.blurb}</p>
          </div>
          <ul className="skills">
            {current.skills.map((s, i) => (
              <li key={s.name} style={{ animationDelay: `${i * 0.04}s` }}>
                <SkillMark skill={s} />
                <span className="skill-text">
                  <span className="skill-name">{s.name}</span>
                  <span className="skill-used">{s.usedIn.join(" · ")}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
