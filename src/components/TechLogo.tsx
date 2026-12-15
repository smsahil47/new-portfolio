import { getLogo, type LogoKey } from "../lib/logos";

interface Props {
  name: LogoKey;
  size?: number;
  /** "brand" draws the mark in its brand colour; "mono" uses currentColor. */
  tone?: "brand" | "mono";
  className?: string;
}

export default function TechLogo({ name, size = 20, tone = "brand", className }: Props) {
  const logo = getLogo(name);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill={tone === "brand" ? logo.color : "currentColor"}
      role="img"
      aria-label={logo.title}
    >
      <path d={logo.path} />
    </svg>
  );
}

/** For skills with no brand mark (RLS, pgTAP…): a short monospace monogram in the same tile. */
export function Monogram({ text, className }: { text: string; className?: string }) {
  return (
    <span className={`monogram ${className ?? ""}`} aria-hidden="true">
      {text}
    </span>
  );
}
