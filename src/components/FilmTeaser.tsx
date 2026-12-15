import { useEffect, useRef } from "react";
import type { Film } from "../data/projects";
import { lockScroll, prefersReducedMotion } from "../lib/motion";
import FilmPlayer from "./FilmPlayer";

/**
 * A silent looping preview that advertises a walkthrough video. The loop only loads once it is near the
 * viewport, and stays a still image for visitors who prefer reduced motion. Pressing it opens the full film.
 */
export function FilmTeaser({ film, name, onOpen }: { film: Film; name: string; onOpen: () => void }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        if (e.isIntersecting) {
          if (!v.src) v.src = film.preview;
          void v.play().catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [film.preview]);

  return (
    <button type="button" className="film-teaser" onClick={onOpen} data-cursor="Play" aria-label={`Play the ${film.duration} ${name} walkthrough video, with sound`}>
      <span className="film-teaser-screen">
        <video ref={video} poster={film.previewPoster} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
        <span className="film-teaser-badge">
          <i aria-hidden="true" /> Video · {film.duration}
        </span>
        <span className="film-teaser-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
          </svg>
        </span>
      </span>
      <span className="film-teaser-label">
        Watch the walkthrough <span>Narrated · sound on</span>
      </span>
    </button>
  );
}

/** The full walkthrough in a modal, starting straight away with sound. */
export function FilmDialog({ film, name, onClose }: { film: Film; name: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    lockScroll(true);
    return () => {
      lockScroll(false);
      if (dialog.open) dialog.close();
      // The dialog unmounts on close, so hand focus back to whatever opened it.
      requestAnimationFrame(() => opener?.focus({ preventScroll: true }));
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="film-dialog"
      aria-label={`${name} walkthrough`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="film-dialog-head">
        <span>
          {name} — walkthrough · {film.duration}
        </span>
        <button type="button" className="film-dialog-close" onClick={onClose}>
          Close
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <FilmPlayer film={film} label={`${name} walkthrough video, ${film.duration}, narrated`} autoStart />
      <p className="film-dialog-note">{film.note}</p>
    </dialog>
  );
}
