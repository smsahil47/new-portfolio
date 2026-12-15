import { logoFor } from "../lib/logos";
import TechLogo from "./TechLogo";

/** Technology chips, each with its mark where one exists. */
export default function StackList({ items, className = "chapter-stack" }: { items: string[]; className?: string }) {
  return (
    <ul className={className} aria-label="Technology">
      {items.map((s) => {
        const logo = logoFor(s);
        return (
          <li key={s}>
            {logo && <TechLogo name={logo} size={13} tone="mono" />}
            {s}
          </li>
        );
      })}
    </ul>
  );
}
