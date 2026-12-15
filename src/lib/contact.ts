// Enquiry form rules, shared by the form in the browser and the /api/contact function, so both
// sides validate the same way. Keep this file free of imports: the serverless function loads it
// directly.

export const ENQUIRY_TYPES = [
  { value: "project", label: "New project" },
  { value: "freelance", label: "Freelance / contract" },
  { value: "role", label: "Full-time role" },
  { value: "other", label: "Something else" },
] as const;

export const BUDGETS = ["Not sure yet", "Under ₹50k", "₹50k – ₹1.5L", "₹1.5L – ₹5L", "₹5L+"] as const;
export const TIMELINES = ["Flexible", "Within a month", "1–3 months", "3+ months"] as const;

export type EnquiryType = (typeof ENQUIRY_TYPES)[number]["value"];

export interface Enquiry {
  name: string;
  email: string;
  company: string;
  type: EnquiryType | "";
  budget: string;
  timeline: string;
  message: string;
}

export type EnquiryField = keyof Enquiry;
export type EnquiryErrors = Partial<Record<EnquiryField, string>>;

export const LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  company: { max: 120 },
  message: { min: 20, max: 4000 },
} as const;

/** Project-type enquiries also ask for budget and timeline. */
export const isProjectType = (type: string) => type === "project" || type === "freelance";

export const emptyEnquiry: Enquiry = { name: "", email: "", company: "", type: "", budget: "", timeline: "", message: "" };

// Pragmatic address check: one @, a dot in the domain, no spaces. The real check is the reply.
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function validateField(field: EnquiryField, value: string, all: Enquiry): string | undefined {
  const v = value.trim();
  switch (field) {
    case "name":
      if (!v) return "Tell me your name.";
      if (v.length < LIMITS.name.min) return "That name looks too short.";
      if (v.length > LIMITS.name.max) return `Keep it under ${LIMITS.name.max} characters.`;
      return undefined;
    case "email":
      if (!v) return "I need an email address to reply to.";
      if (v.length > LIMITS.email.max || !EMAIL.test(v)) return "That doesn't look like a valid email address.";
      return undefined;
    case "company":
      if (v.length > LIMITS.company.max) return `Keep it under ${LIMITS.company.max} characters.`;
      return undefined;
    case "type":
      if (!ENQUIRY_TYPES.some((t) => t.value === v)) return "Choose what this is about.";
      return undefined;
    case "budget":
      if (v && (!isProjectType(all.type) || !(BUDGETS as readonly string[]).includes(v))) return "Choose a budget from the list.";
      return undefined;
    case "timeline":
      if (v && (!isProjectType(all.type) || !(TIMELINES as readonly string[]).includes(v))) return "Choose a timeline from the list.";
      return undefined;
    case "message":
      if (!v) return "Tell me a little about it.";
      if (v.length < LIMITS.message.min) return `A few more words, please: at least ${LIMITS.message.min} characters.`;
      if (v.length > LIMITS.message.max) return `Keep it under ${LIMITS.message.max} characters.`;
      return undefined;
  }
}

export function validateEnquiry(input: Enquiry): EnquiryErrors {
  const errors: EnquiryErrors = {};
  for (const field of Object.keys(emptyEnquiry) as EnquiryField[]) {
    const message = validateField(field, input[field], input);
    if (message) errors[field] = message;
  }
  return errors;
}

/** Coerces an untrusted JSON body into an Enquiry with string fields only. */
export function toEnquiry(body: unknown): Enquiry {
  const src = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const str = (k: string) => (typeof src[k] === "string" ? (src[k] as string) : "");
  const type = str("type");
  return {
    name: str("name").trim(),
    email: str("email").trim(),
    company: str("company").trim(),
    type: ENQUIRY_TYPES.some((t) => t.value === type) ? (type as EnquiryType) : "",
    budget: isProjectType(type) ? str("budget").trim() : "",
    timeline: isProjectType(type) ? str("timeline").trim() : "",
    message: str("message").trim(),
  };
}

export type ContactResponse =
  | { ok: true }
  | { ok: false; error: "validation"; fields: EnquiryErrors }
  | { ok: false; error: "rate_limited" | "not_configured" | "send_failed" | "bad_request" };

/** Browser event fired after an enquiry is accepted (the contact backdrop reacts to it). */
export const ENQUIRY_SENT = "enquiry:sent";
