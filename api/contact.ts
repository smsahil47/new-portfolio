// POST /api/contact: validates an enquiry and emails it to me through Resend.
//
// Environment (set in Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY      required to send. Without it the endpoint answers 503 and the form offers email instead.
//   CONTACT_TO_EMAIL    where enquiries go. Defaults to the address on the site.
//   CONTACT_FROM_EMAIL  verified sender, e.g. "Portfolio <hello@smsahil.site>". Defaults to Resend's test sender,
//                       which can only deliver to the Resend account's own address.
//   CONTACT_DRY_RUN=1   log instead of sending (local testing).
import { toEnquiry, validateEnquiry, ENQUIRY_TYPES, type ContactResponse, type Enquiry } from "../src/lib/contact.js";

const MAX_BODY = 20_000;
const MIN_FILL_MS = 2500; // humans take longer than this to fill the form
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const DEFAULT_TO = "smsahil00971@gmail.com";

// Best effort: per function instance, which is enough to stop a burst from one client.
const hits = new Map<string, number[]>();

function rateLimited(ip: string, now: number) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

const json = (body: ContactResponse, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function compose(e: Enquiry) {
  const type = ENQUIRY_TYPES.find((t) => t.value === e.type)?.label ?? e.type;
  const rows: [string, string][] = [
    ["Name", e.name],
    ["Email", e.email],
    ["Company", e.company || "—"],
    ["About", type],
  ];
  if (e.budget) rows.push(["Budget", e.budget]);
  if (e.timeline) rows.push(["Timeline", e.timeline]);
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${e.message}`;
  const html =
    `<table style="font-family:system-ui,sans-serif;font-size:14px;border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#667">${k}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`).join("") +
    `</table><p style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(e.message)}</p>`;
  return { subject: `Enquiry: ${type} — ${e.name}`.slice(0, 140), text, html };
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return json({ ok: false, error: "bad_request" }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ ok: false, error: "bad_request" }, 415);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, error: "bad_request" }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  // Bots: a filled honeypot or an instant submit gets a quiet "ok" so it has nothing to learn from.
  const elapsed = typeof body.elapsed === "number" ? body.elapsed : 0;
  if ((typeof body.website === "string" && body.website !== "") || elapsed < MIN_FILL_MS) return json({ ok: true });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip, Date.now())) return json({ ok: false, error: "rate_limited" }, 429);

  const enquiry = toEnquiry(body);
  const fields = validateEnquiry(enquiry);
  if (Object.keys(fields).length > 0) return json({ ok: false, error: "validation", fields }, 422);

  const mail = compose(enquiry);
  if (process.env.CONTACT_DRY_RUN === "1") {
    console.info("[contact] dry run\n" + mail.text);
    return json({ ok: true });
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) return json({ ok: false, error: "not_configured" }, 503);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: [process.env.CONTACT_TO_EMAIL || DEFAULT_TO],
        reply_to: enquiry.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
    });
    if (!res.ok) {
      console.error("[contact] Resend responded", res.status, await res.text());
      return json({ ok: false, error: "send_failed" }, 502);
    }
    return json({ ok: true });
  } catch (err) {
    console.error("[contact] send failed", err);
    return json({ ok: false, error: "send_failed" }, 502);
  }
}
