import { useEffect, useMemo, useRef, useState } from "react";
import { CERT_KINDS, certifications, type Cert, type CertKind } from "../data/certifications";
import { lockScroll } from "../lib/motion";
import { ArrowLeft, ArrowRight } from "./Icons";

const INITIAL = 8;
const KIND_LABEL: Record<CertKind, string> = { internship: "Internship", course: "Course", event: "Workshop / event" };

function Viewer({ list, index, onIndex, onClose }: { list: Cert[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cert = list[index]!;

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
      className="cert-viewer"
      aria-labelledby="cert-viewer-title"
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
      <div className="cert-viewer-inner">
        <figure>
          <img key={cert.id} src={`/certificate${cert.id}.webp`} alt={`${cert.title} certificate, ${cert.issuer}`} decoding="async" />
        </figure>
        <div className="cert-viewer-bar">
          <div>
            <span className="cert-kind">{KIND_LABEL[cert.kind]}</span>
            <h3 id="cert-viewer-title">{cert.title}</h3>
            <p>
              {cert.issuer} · {cert.date}
              {cert.detail ? ` · ${cert.detail}` : ""}
            </p>
          </div>
          <div className="cert-viewer-nav">
            <span aria-live="polite">
              {index + 1} / {list.length}
            </span>
            <button type="button" onClick={() => step(-1)} aria-label="Previous certificate">
              <ArrowLeft size={18} />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next certificate">
              <ArrowRight size={18} />
            </button>
            <button type="button" className="cert-close" onClick={onClose} autoFocus>
              Close
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function Certifications() {
  const [kind, setKind] = useState<CertKind | "all">("all");
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const list = useMemo(() => certifications.filter((c) => kind === "all" || c.kind === kind), [kind]);
  const shown = expanded ? list : list.slice(0, INITIAL);
  const count = (k: CertKind | "all") => (k === "all" ? certifications.length : certifications.filter((c) => c.kind === k).length);

  const close = () => {
    setOpen(null);
    requestAnimationFrame(() => returnFocus.current?.focus());
  };

  return (
    <div className="certs" id="certifications">
      <div className="certs-head" data-reveal>
        <div>
          <span className="eyebrow">Certifications &amp; training</span>
          <h3>
            {certifications.length} certificates: internships, courses and workshops.
          </h3>
        </div>
        <div className="certs-filter" role="group" aria-label="Filter certificates">
          {CERT_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => {
                setKind(k.id);
                setExpanded(false);
              }}
            >
              {k.label} <span>{count(k.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="certs-grid">
        {shown.map((c, i) => (
          <li key={c.id} style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}>
            <button
              type="button"
              className="cert-card"
              onClick={(e) => {
                returnFocus.current = e.currentTarget;
                setOpen(list.indexOf(c));
              }}
              aria-label={`${c.title}, ${c.issuer}, ${c.date}. Open certificate`}
            >
              <span className="cert-thumb">
                <img src={`/certificates/thumb-${c.id}.webp`} alt="" width={c.w} height={c.h} loading="lazy" decoding="async" />
              </span>
              <span className="cert-meta">
                <span className="cert-kind">
                  {KIND_LABEL[c.kind]} · {c.date}
                </span>
                <span className="cert-title">{c.title}</span>
                <span className="cert-issuer">{c.issuer}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {list.length > INITIAL && (
        <div className="certs-more">
          <button type="button" className="btn btn-ghost" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
            {expanded ? "Show fewer" : `Show all ${list.length}`}
          </button>
        </div>
      )}

      {open !== null && list[open] && <Viewer list={list} index={open} onIndex={setOpen} onClose={close} />}
    </div>
  );
}
