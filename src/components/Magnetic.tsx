import type { ReactNode } from "react";
import { useMagnetic } from "../lib/hooks";

/** Wraps any control so it leans towards the cursor on hover (fine pointers only). */
export default function Magnetic({ children, strength = 0.3, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useMagnetic<HTMLSpanElement>(strength);
  return (
    <span ref={ref} className={`magnetic ${className}`}>
      {children}
    </span>
  );
}
