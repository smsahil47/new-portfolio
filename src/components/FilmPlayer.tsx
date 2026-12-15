import { useEffect, useRef, useState } from "react";
import type { Film } from "../data/projects";

/**
 * A vertical walkthrough video in a slim device frame. Nothing downloads until the visitor presses play;
 * after that the native controls take over, and the video pauses itself when scrolled out of view.
 */
export default function FilmPlayer({ film, label, autoStart = false }: { film: Film; label: string; autoStart?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v || !started) return;
    const io = new IntersectionObserver(([e]) => {
      if (e && !e.isIntersecting && !v.paused) v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [started]);

  useEffect(() => {
    if (autoStart) play();
  }, [autoStart]);

  const play = () => {
    const v = video.current;
    if (!v) return;
    setStarted(true);
    void v.play().catch(() => {
      // Autoplay with sound can be refused; the visible controls let the visitor start it themselves.
    });
  };

  return (
    <div className={`film ${started ? "is-started" : ""}`} style={{ aspectRatio: `${film.w} / ${film.h}` }}>
      <video
        ref={video}
        src={film.src}
        poster={film.poster}
        width={film.w}
        height={film.h}
        preload="none"
        playsInline
        controls={started}
        aria-label={label}
      />
      {!started && (
        <button type="button" className="film-play" onClick={play} data-cursor="Play">
          <span className="film-play-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="film-play-text">
            Play walkthrough <span>{film.duration} · sound on</span>
          </span>
        </button>
      )}
    </div>
  );
}
