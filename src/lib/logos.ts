// Official brand marks from Simple Icons (CC0). Only the icons imported here end up in the bundle.
import {
  siCloudflare,
  siCloudflareworkers,
  siExpress,
  siFigma,
  siFirebase,
  siFlutter,
  siGit,
  siGithub,
  siGithubactions,
  siGsap,
  siMongodb,
  siMongoose,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siPhonepe,
  siPostgresql,
  siReact,
  siReactquery,
  siResend,
  siSupabase,
  siTailwindcss,
  siThreedotjs,
  siTurborepo,
  siTypescript,
  siVercel,
  siVite,
  siVitest,
  siZod,
  type SimpleIcon,
} from "simple-icons";

const registry = {
  react: siReact,
  nextjs: siNextdotjs,
  typescript: siTypescript,
  tailwind: siTailwindcss,
  tanstack: siReactquery,
  three: siThreedotjs,
  gsap: siGsap,
  flutter: siFlutter,
  supabase: siSupabase,
  zod: siZod,
  phonepe: siPhonepe,
  resend: siResend,
  cloudflare: siCloudflare,
  workers: siCloudflareworkers,
  node: siNodedotjs,
  nestjs: siNestjs,
  postgres: siPostgresql,
  express: siExpress,
  mongodb: siMongodb,
  mongoose: siMongoose,
  firebase: siFirebase,
  git: siGit,
  github: siGithub,
  actions: siGithubactions,
  vitest: siVitest,
  turborepo: siTurborepo,
  vercel: siVercel,
  vite: siVite,
  figma: siFigma,
} satisfies Record<string, SimpleIcon>;

export type LogoKey = keyof typeof registry;

export interface Logo {
  title: string;
  path: string;
  /** Brand colour, lightened where needed so it reads on the dark surfaces. */
  color: string;
}

// WCAG relative luminance.
const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (r: number, g: number, b: number) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/** Mixes a brand colour towards white until it has at least 3.5:1 contrast on the site's navy. */
function readable(hex: string) {
  const n = parseInt(hex, 16);
  let [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const bg = 0.011; // #121828
  for (let i = 0; i < 12 && (luminance(r, g, b) + 0.05) / (bg + 0.05) < 3.5; i++) {
    r += (255 - r) * 0.18;
    g += (255 - g) * 0.18;
    b += (255 - b) * 0.18;
  }
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;
}

const cache = new Map<LogoKey, Logo>();
export function getLogo(key: LogoKey): Logo {
  let logo = cache.get(key);
  if (!logo) {
    const icon = registry[key];
    logo = { title: icon.title, path: icon.path, color: readable(icon.hex) };
    cache.set(key, logo);
  }
  return logo;
}

// Matches free-text stack names ("Next.js 16", "MongoDB Atlas") to a logo.
const MATCHERS: [RegExp, LogoKey][] = [
  [/^next\.?js/i, "nextjs"],
  [/^react query|^tanstack/i, "tanstack"],
  [/^react/i, "react"],
  [/^typescript/i, "typescript"],
  [/^tailwind/i, "tailwind"],
  [/^three/i, "three"],
  [/^gsap/i, "gsap"],
  [/^flutter/i, "flutter"],
  [/^supabase/i, "supabase"],
  [/^zod/i, "zod"],
  [/^resend/i, "resend"],
  [/^cloudflare workers/i, "workers"],
  [/^cloudflare/i, "cloudflare"],
  [/^node/i, "node"],
  [/^nest/i, "nestjs"],
  [/^postgre/i, "postgres"],
  [/^express/i, "express"],
  [/^mongodb/i, "mongodb"],
  [/^mongoose/i, "mongoose"],
  [/^firebase/i, "firebase"],
  [/^vite$/i, "vite"],
  [/^vitest/i, "vitest"],
  [/^vercel/i, "vercel"],
  [/^turborepo/i, "turborepo"],
  [/^figma/i, "figma"],
];

export function logoFor(name: string): LogoKey | undefined {
  return MATCHERS.find(([re]) => re.test(name.trim()))?.[1];
}
