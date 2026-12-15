import type { LogoKey } from "../lib/logos";

// Skills are organised as layers of a running system. Each one cites where it was actually used.
export type LayerId = "frontend" | "apis" | "backend" | "data" | "workflow";

export interface Skill {
  name: string;
  usedIn: string[];
  /** Official marks, drawn in brand colour. */
  logos?: LogoKey[];
  /** Short monogram for things that have no mark (RLS, pgTAP…). */
  mark?: string;
}

export interface Layer {
  id: LayerId;
  index: string;
  title: string;
  blurb: string;
  skills: Skill[];
}

export const layers: Layer[] = [
  {
    id: "frontend",
    index: "L1",
    title: "Frontend Engineering",
    blurb: "Interfaces that stay fast and legible on the device people actually use.",
    skills: [
      { name: "React", usedIn: ["KARVEX", "Game Terminal", "Econo Cooling", "Oota"], logos: ["react"] },
      { name: "Next.js App Router", usedIn: ["Game Terminal", "Evince", "Keianza", "Hotel Brindavan", "Tropical Bay"], logos: ["nextjs"] },
      { name: "TypeScript", usedIn: ["KARVEX", "Game Terminal", "Evince", "This site"], logos: ["typescript"] },
      { name: "Tailwind CSS", usedIn: ["Game Terminal", "Evince", "Econo Cooling", "Blue Horizon"], logos: ["tailwind"] },
      { name: "TanStack Query", usedIn: ["KARVEX"], logos: ["tanstack"] },
      { name: "Three.js / R3F", usedIn: ["Game Terminal", "This site"], logos: ["three"] },
      { name: "GSAP & motion", usedIn: ["This site", "Game Terminal"], logos: ["gsap"] },
      { name: "Flutter", usedIn: ["Game Terminal mobile"], logos: ["flutter"] },
    ],
  },
  {
    id: "apis",
    index: "L2",
    title: "APIs & Integrations",
    blurb: "Contracts between systems, validated at the edges.",
    skills: [
      { name: "REST APIs", usedIn: ["Keianza", "Evince"], mark: "{ }" },
      { name: "Supabase Auth & Realtime", usedIn: ["Game Terminal", "KARVEX"], logos: ["supabase"] },
      { name: "Zod validation", usedIn: ["KARVEX"], logos: ["zod"] },
      { name: "NextAuth + email OTP", usedIn: ["Evince"], mark: "OTP" },
      { name: "PhonePe PG (sandbox)", usedIn: ["Evince"], logos: ["phonepe"] },
      { name: "EmailJS · Resend", usedIn: ["Econo Cooling", "Evince"], logos: ["resend"] },
      { name: "Cloudflare Turnstile", usedIn: ["KARVEX"], logos: ["cloudflare"] },
    ],
  },
  {
    id: "backend",
    index: "L3",
    title: "Backend Engineering",
    blurb: "Business rules placed where no client can skip them.",
    skills: [
      { name: "Node.js", usedIn: ["Evince", "Econo Cooling"], logos: ["node"] },
      { name: "NestJS microservices", usedIn: ["Keianza"], logos: ["nestjs"] },
      { name: "Next.js route handlers", usedIn: ["Evince"], logos: ["nextjs"] },
      { name: "Postgres functions (RPC)", usedIn: ["KARVEX"], logos: ["postgres"] },
      { name: "Express", usedIn: ["Econo Cooling (SMTP service)"], logos: ["express"] },
      { name: "Idempotent writes", usedIn: ["KARVEX", "Game Terminal"], mark: "1×" },
    ],
  },
  {
    id: "data",
    index: "L4",
    title: "Databases",
    blurb: "Schemas that encode the rules, and tests that try to break them.",
    skills: [
      { name: "PostgreSQL", usedIn: ["KARVEX", "Game Terminal"], logos: ["postgres"] },
      { name: "Row-Level Security", usedIn: ["KARVEX", "Game Terminal"], mark: "RLS" },
      { name: "Supabase", usedIn: ["KARVEX", "Game Terminal"], logos: ["supabase"] },
      { name: "pgTAP", usedIn: ["KARVEX"], mark: "TAP" },
      { name: "MongoDB · Mongoose", usedIn: ["Evince"], logos: ["mongodb", "mongoose"] },
      { name: "Firebase", usedIn: ["Portfolio v5"], logos: ["firebase"] },
    ],
  },
  {
    id: "workflow",
    index: "L5",
    title: "Development Workflow",
    blurb: "The habits that keep a codebase shippable.",
    skills: [
      { name: "Git & GitHub", usedIn: ["Every project"], logos: ["git", "github"] },
      { name: "GitHub Actions CI", usedIn: ["KARVEX"], logos: ["actions"] },
      { name: "Vitest · Playwright", usedIn: ["KARVEX", "Evince"], logos: ["vitest"] },
      { name: "Turborepo", usedIn: ["Keianza"], logos: ["turborepo"] },
      { name: "Vercel", usedIn: ["Econo Cooling", "This site"], logos: ["vercel"] },
      { name: "Cloudflare Workers", usedIn: ["KARVEX"], logos: ["workers"] },
      { name: "Figma", usedIn: ["Client sites"], logos: ["figma"] },
    ],
  },
];
