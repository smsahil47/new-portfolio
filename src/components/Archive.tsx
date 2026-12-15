import { useEffect, useMemo, useRef, useState } from "react";
import { ARCHIVE_KINDS, archive, type ArchiveKind, type ArchiveProject } from "../data/archive";
import { lockScroll } from "../lib/motion";
import { useReveal } from "../lib/hooks";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "./Icons";

const KIND_LABEL = Object.fromEntries(ARCHIVE_KINDS.map((k) => [k.id, k.label])) as Record<ArchiveKind, string>;
const code = (i: number) => `A${String(i + 1).padStart(2, "0")}`;

/** Deterministic PCB-style artwork for projects that have no real screenshot. */
function CircuitTile({ seed, label }: { seed: string; label: string }) {
  const paths = useMemo(() => {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rnd = () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
    const G = 20;
    const out: { d: string; end: [number, number] }[] = [];
    for (let i = 0; i < 16; i++) {
      const fromLeft = rnd() < 0.5;
      let x = fromLeft ? 0 : 320;
      let y = Math.round(rnd() * 10) * G;
      let d = `M${x} ${y}`;
      const dir = fromLeft ? 1 : -1;
      const runs = 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < runs; k++) {
        x += dir * G * (1 + Math.floor(rnd() * 4));
        d += `H${x}`;
        if (k < runs - 1) {
          const dy = (rnd() < 0.5 ? -1 : 1) * G * (1 + Math.floor(rnd() * 2));
          x += dir * Math.abs(dy);
          y = Math.max(0, Math.min(200, y + dy));
          d += `L${x} ${y}`;
        }
      }
      out.push({ d, end: [x, y] });
    }
    return out;
  }, [seed]);

  return (
    <span className="arch-tile" aria-hidden="true">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        {paths.map((p, i) => (
          <g key={i}>
            <path d={p.d} />
            <circle cx={p.end[0]} cy={p.end[1]} r="3" />
          </g>
        ))}
      </svg>
      <span className="arch-tile-label">{label}</span>
    </span>
  );
}

function Viewer({ list, index, onIndex, onClose }: { list: ArchiveProject[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const p = list[index]!;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    lockScroll(true);
    return () => {
      lockScroll(false);
      if (dialog.open) dialog.close();
    };
  }, []);

  const step = (d: number) => onIndex((index + d + list.length) % list.length);

  return (
    <dialog
      ref={ref}
      className="arch-viewer"
      aria-labelledby="arch-viewer-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      <div className="arch-viewer-inner" key={p.slug}>
        <figure>
          {p.image ? (
            <img src={p.image.src} alt={`${p.title}${p.image.caption ? `, ${p.image.caption.toLowerCase()}` : ", screenshot"}`} width={p.image.w} height={p.image.h} decoding="async" />
          ) : (
            <CircuitTile seed={p.slug} label={p.mark ?? p.title} />
          )}
          <figcaption>{p.image ? (p.image.caption ?? "Screenshot") : "No screenshot available"}</figcaption>
        </figure>
        <div className="arch-viewer-body">
          <span className="arch-kind">
            {code(archive.indexOf(p))} · {KIND_LABEL[p.kind]}
          </span>
          <h3 id="arch-viewer-title">{p.title}</h3>
          <p>{p.summary}</p>
          <ul className="arch-features">
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <ul className="arch-stack" aria-label="Stack">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          {p.note && <p className="arch-note">{p.note}</p>}
          {p.repo && (
            <a className="link-arrow arch-repo" href={p.repo} target="_blank" rel="noopener noreferrer">
              Source on GitHub <ArrowUpRight size={15} />
            </a>
          )}
        </div>
        <div className="cert-viewer-nav arch-viewer-nav">
          <span aria-live="polite">
            {index + 1} / {list.length}
          </span>
          <button type="button" onClick={() => step(-1)} aria-label="Previous project">
            <ArrowLeft size={18} />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next project">
            <ArrowRight size={18} />
          </button>
          <button type="button" className="cert-close" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Earlier projects from the previous portfolio, kept apart from the four case studies. */
export default function Archive() {
  const ref = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<ArchiveKind | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useReveal(ref);

  const list = useMemo(() => archive.filter((p) => kind === "all" || p.kind === kind), [kind]);
  const count = (k: ArchiveKind | "all") => (k === "all" ? archive.length : archive.filter((p) => p.kind === k).length);

  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => returnFocus.current?.focus());
  };

  return (
    <div ref={ref} className="arch" id="archive">
      <div className="arch-head" data-reveal>
        <div>
          <h3>Archive</h3>
          <p>
            {archive.length} earlier projects from college and practice: web apps, machine learning, IoT, graphics and UI
            studies. Smaller in scope than the work above.
          </p>
        </div>
        <div className="certs-filter arch-filter" role="group" aria-label="Filter earlier projects">
          {ARCHIVE_KINDS.map((k) => (
            <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label} <span>{count(k.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="arch-grid">
        {list.map((p, i) => (
          <li key={p.slug} style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}>
            <button
              type="button"
              className="arch-card"
              onClick={(e) => {
                returnFocus.current = e.currentTarget;
                setOpen(i);
              }}
              aria-label={`${p.title}, ${KIND_LABEL[p.kind]}. Open details`}
            >
              <span className="arch-thumb">
                {p.image ? (
                  <img src={p.image.src} alt="" width={p.image.w} height={p.image.h} loading="lazy" decoding="async" />
                ) : (
                  <CircuitTile seed={p.slug} label={p.mark ?? p.title} />
                )}
              </span>
              <span className="arch-meta">
                <span className="arch-kind">
                  {code(archive.indexOf(p))} · {KIND_LABEL[p.kind]}
                </span>
                <span className="arch-title">{p.title}</span>
                <span className="arch-summary">{p.summary}</span>
                <span className="arch-stackline">{p.stack.join(" · ")}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open !== null && list[open] && <Viewer list={list} index={open} onIndex={setOpen} onClose={close} />}
    </div>
  );
}
