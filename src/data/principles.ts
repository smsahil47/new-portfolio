// Engineering philosophy. Each principle points to where it shows up in a real project.
export interface Principle {
  topic: string;
  statement: string;
  body: string;
  practice: { project: string; detail: string };
  evidence: string[];
  source: string;
  /** An extra belief that rides on the same principle, with its own evidence. */
  followUp?: { text: string; evidence: string; source: string };
}

export const philosophy = {
  title: ["Good software is built on", "good decisions."],
  intro:
    "I care about how software works beneath the surface just as much as how it feels to use. Here's what that looks like in the products I've built.",
  closingLabel: "The principle behind it all:",
  closing: [
    "I believe software should be worth what a client invests in it. It should solve real problems, work reliably, and deliver lasting value.",
    "And my responsibility doesn't end at delivery — I believe in standing by my work and supporting the people who trust me with it.",
  ],
} as const;

export const principles: Principle[] = [
  {
    topic: "Architecture",
    statement: "Build it right from the inside.",
    body: "A good interface is only one part of a good product. I focus on the systems behind it — how data flows, how business rules work, and how everything fits together.",
    practice: { project: "KARVEX", detail: "Database-driven billing and transaction logic." },
    evidence: ["save_voucher · SECURITY DEFINER"],
    source: "KARVEX",
  },
  {
    topic: "Security",
    statement: "Trust should be earned, not assumed.",
    body: "Security shouldn't depend on what the interface allows. I build permissions and access rules into the backend, so users can only do what their roles permit.",
    practice: { project: "Game Terminal", detail: "Role-based access and database-level security." },
    evidence: ["RLS · current_app_role()"],
    source: "Game Terminal",
  },
  {
    topic: "Maintainability",
    statement: "Build for the next change, too.",
    body: "Software shouldn't become harder to work with every time a feature is added. I prefer reusable components, clear structure, and systems that are easier to understand and extend.",
    practice: { project: "Game Terminal", detail: "Shared dashboard components and read-only views." },
    evidence: ["ReadOnlyProvider"],
    source: "Game Terminal",
  },
  {
    topic: "Performance & Experience",
    statement: "Make it feel as good as it works.",
    body: "A product should feel fast, intuitive, and natural on the device it's designed for. I pay attention to loading, interactions, responsiveness, and the details people notice when using it.",
    practice: { project: "Game Terminal", detail: "Tablet-first interface and targeted real-time updates." },
    evidence: ["loadAppData('operations')", "768 — 1024px first"],
    source: "Game Terminal",
  },
  {
    topic: "Problem Solving",
    statement: "Understand the problem before fixing it.",
    body: "I believe in testing assumptions, questioning unexpected results, and solving the actual problem rather than hiding its symptoms.",
    practice: {
      project: "Game Terminal",
      detail: "Improving database security tests after discovering that a successful query didn't necessarily mean a successful test.",
    },
    evidence: ["0 rows ≠ denied"],
    source: "Game Terminal",
    followUp: {
      text: "I also believe in documenting what is built, what remains, and what risks still exist.",
      evidence: "docs/SECURITY.md",
      source: "KARVEX",
    },
  },
];
