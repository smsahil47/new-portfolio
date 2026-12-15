import { useId, useState } from "react";
import type { DiagramKind } from "../data/projects";

/* ------------------------------------------------------------------ */
/* KARVEX — security strata                                            */
/* ------------------------------------------------------------------ */

const strata = [
  { name: "Browser", tag: "publishable key only", body: "The app refuses to start if it is handed a secret or service-role key. Every request runs as the signed-in user." },
  { name: "Auth", tag: "Supabase Auth · Turnstile · TOTP", body: "CAPTCHA on sign-up, sign-in and reset. Once a user enrols MFA, RLS returns nothing until the session is aal2." },
  { name: "Row-Level Security", tag: "every table", body: "A user sees only businesses they belong to. Owners do everything, staff keep records, accountants read and audit." },
  { name: "Database functions", tag: "save_voucher · save_payment · …", body: "Validate every field, recompute GST and totals, move stock and payments in one transaction. Browser amounts are ignored; request keys reject replays." },
  { name: "Triggers & constraints", tag: "KX402 · append-only", body: "No active plan means no writes, on every financial table. Bills can't be overpaid, stock can't go negative, audit and stock logs can't be edited." },
];

function KarvexStrata() {
  const [active, setActive] = useState(3);
  const id = useId();
  return (
    <div className="strata" role="list">
      <div className="strata-rail" aria-hidden="true">
        <span className="strata-packet" />
      </div>
      {strata.map((s, i) => (
        <div role="listitem" key={s.name} className={`stratum ${i === active ? "is-active" : ""}`}>
          <button
            type="button"
            className="stratum-head"
            aria-expanded={i === active}
            aria-controls={`${id}-${i}`}
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
          >
            <span className="stratum-index">0{i + 1}</span>
            <span className="stratum-name">{s.name}</span>
            <span className="stratum-tag">{s.tag}</span>
          </button>
          <div className="stratum-body" id={`${id}-${i}`}>
            <p>{s.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Generic flow                                                        */
/* ------------------------------------------------------------------ */

interface Step {
  title: string;
  sub: string;
  tag?: string;
  variant?: "accent" | "muted" | "warn" | "dashed";
}

function Flow({ steps, branch }: { steps: Step[]; branch?: { from: number; step: Step } }) {
  return (
    <div className="flow">
      <ol className="flow-track">
        {steps.map((s, i) => (
          <li key={s.title} className={`flow-node ${s.variant ? `is-${s.variant}` : ""}`}>
            {i > 0 && <span className="flow-link" aria-hidden="true" style={{ animationDelay: `${i * 0.35}s` }} />}
            <span className="flow-index">{String(i + 1).padStart(2, "0")}</span>
            <strong>{s.title}</strong>
            <span className="flow-sub">{s.sub}</span>
            {s.tag && <code>{s.tag}</code>}
          </li>
        ))}
      </ol>
      {branch && (
        <div className={`flow-branch is-${branch.step.variant ?? "muted"}`} style={{ ["--from" as string]: branch.from }}>
          <span className="flow-branch-line" aria-hidden="true" />
          <div className="flow-node">
            <strong>{branch.step.title}</strong>
            <span className="flow-sub">{branch.step.sub}</span>
            {branch.step.tag && <code>{branch.step.tag}</code>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Diagram({ kind }: { kind: DiagramKind }) {
  switch (kind) {
    case "karvex":
      return <KarvexStrata />;
    case "game-terminal":
      return (
        <Flow
          steps={[
            { title: "Receptionist", sub: "Tablet on the café floor", tag: "startSession()" },
            { title: "Pool re-check", sub: "Free controllers counted against live rows", tag: "fetchControllersInUse()" },
            { title: "Postgres + RLS", sub: "Role-scoped policies on all 10 tables", tag: "current_app_role()", variant: "accent" },
            { title: "Realtime", sub: "One channel, row-level patches", tag: "postgres_changes" },
            { title: "Owner", sub: "Phone, anywhere: live and read-only", tag: "SESSION_SYNCED" },
          ]}
          branch={{ from: 5, step: { title: "Owner tries to write", sub: "No INSERT/UPDATE/DELETE policy exists for the role", tag: "rejected by Postgres", variant: "warn" } }}
        />
      );
    case "evince":
      return (
        <Flow
          steps={[
            { title: "Storefront", sub: "Next.js pages, cart context", tag: "app/" },
            { title: "Route handlers", sub: "Products, search, reviews, orders, auth", tag: "app/api/*" },
            { title: "MongoDB Atlas", sub: "Product catalogue, orders and subscribers", tag: "Order · Newsletter", variant: "accent" },
            { title: "Notifications", sub: "OTP and welcome emails, WhatsApp order alerts", tag: "Resend · Nodemailer" },
          ]}
          branch={{ from: 2, step: { title: "PhonePe checkout", sub: "Create order, callback, status check", tag: "sandbox (UAT) · not live", variant: "dashed" } }}
        />
      );
    case "econo":
      return (
        <Flow
          steps={[
            { title: "Visitor", sub: "Mostly on a phone", tag: "mobile-first" },
            { title: "Static SPA", sub: "React on Vercel, custom domain", tag: "sitemap · robots", variant: "accent" },
            { title: "Email enquiry", sub: "Form sent straight to the inbox", tag: "EmailJS" },
            { title: "Callback", sub: "WhatsApp message, prefilled", tag: "wa.me" },
          ]}
        />
      );
  }
}
