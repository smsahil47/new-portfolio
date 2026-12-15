import type { CSSProperties } from "react";
import type { Theme } from "../data/projects";

/** Maps a project theme onto the --c-* custom properties used by the work section and case studies. */
export const themeVars = (t: Theme): CSSProperties =>
  ({
    "--c-bg": t.bg,
    "--c-surface": t.surface,
    "--c-ink": t.ink,
    "--c-muted": t.muted,
    "--c-accent": t.accent,
    "--c-line": t.line,
  }) as CSSProperties;
