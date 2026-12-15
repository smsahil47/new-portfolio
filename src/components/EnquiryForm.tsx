import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { profile } from "../data/profile";
import {
  BUDGETS,
  emptyEnquiry,
  ENQUIRY_SENT,
  ENQUIRY_TYPES,
  isProjectType,
  LIMITS,
  TIMELINES,
  validateEnquiry,
  validateField,
  type ContactResponse,
  type Enquiry,
  type EnquiryErrors,
  type EnquiryField,
} from "../lib/contact";
import { ArrowRight, Check } from "./Icons";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; name: string; email: string } | { kind: "error"; message: string };

const ORDER: EnquiryField[] = ["name", "email", "company", "type", "budget", "timeline", "message"];

const PLACEHOLDER: Record<string, string> = {
  project: "What are you building, who is it for, and where are you now? Links help.",
  freelance: "What needs doing, the stack if you know it, and when you need it.",
  role: "The role, the team, and a link to the job description.",
  other: "What's on your mind?",
  "": "What are you building, who is it for, and where are you now?",
};

function mailtoFor(v: Enquiry) {
  const type = ENQUIRY_TYPES.find((t) => t.value === v.type)?.label ?? "Enquiry";
  const lines = [v.message, "", `— ${v.name}${v.company ? `, ${v.company}` : ""}`];
  if (v.budget) lines.push(`Budget: ${v.budget}`);
  if (v.timeline) lines.push(`Timeline: ${v.timeline}`);
  const body = lines.join("\n").slice(0, 1800);
  return `mailto:${profile.email}?subject=${encodeURIComponent(`${type} — ${v.name || "enquiry"}`)}&body=${encodeURIComponent(body)}`;
}

export default function EnquiryForm() {
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;
  const [values, setValues] = useState<Enquiry>(emptyEnquiry);
  const [touched, setTouched] = useState<Partial<Record<EnquiryField, boolean>>>({});
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const startedAt = useRef(Date.now());
  const honeypot = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const project = isProjectType(values.type);

  const update = (field: EnquiryField, value: string) => {
    const next = { ...values, [field]: value } as Enquiry;
    if (field === "type" && !isProjectType(value)) {
      next.budget = "";
      next.timeline = "";
    }
    setValues(next);
    if (touched[field] || field === "type") setErrors((e) => ({ ...e, [field]: validateField(field, value, next) }));
  };

  const onChange = (field: EnquiryField) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    update(field, e.target.value);

  const onBlur = (field: EnquiryField) => () => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((e) => ({ ...e, [field]: validateField(field, values[field], values) }));
  };

  const focusFirst = (errs: EnquiryErrors) => {
    const first = ORDER.find((f) => errs[f]);
    if (!first) return;
    const el = first === "type" ? formRef.current?.querySelector<HTMLInputElement>(`input[name="type"]`) : document.getElementById(id(first));
    el?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status.kind === "sending") return;
    const errs = validateEnquiry(values);
    setTouched(Object.fromEntries(ORDER.map((f) => [f, true])));
    setErrors(errs);
    const count = Object.keys(errs).length;
    if (count > 0) {
      setSummary(count === 1 ? "One field needs a look before this can be sent." : `${count} fields need a look before this can be sent.`);
      focusFirst(errs);
      return;
    }
    setSummary("");
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...values, website: honeypot.current?.value ?? "", elapsed: Date.now() - startedAt.current }),
      });
      const data = (await res.json().catch(() => null)) as ContactResponse | null;
      if (data?.ok) {
        setStatus({ kind: "sent", name: values.name.split(" ")[0] ?? values.name, email: values.email });
        window.dispatchEvent(new Event(ENQUIRY_SENT));
        return;
      }
      if (data && data.error === "validation") {
        setErrors(data.fields);
        setStatus({ kind: "idle" });
        setSummary("Some fields need a look before this can be sent.");
        focusFirst(data.fields);
        return;
      }
      setStatus({
        kind: "error",
        message:
          data?.error === "rate_limited"
            ? "That's a lot of messages in a short time. Try again in a few minutes, or email me directly."
            : "The form couldn't send just now. Your message is still here: send it by email instead.",
      });
    } catch {
      setStatus({ kind: "error", message: "You seem to be offline. Your message is still here: send it by email instead." });
    }
  };

  const reset = () => {
    setValues(emptyEnquiry);
    setTouched({});
    setErrors({});
    setSummary("");
    setStatus({ kind: "idle" });
    startedAt.current = Date.now();
  };

  if (status.kind === "sent") {
    return (
      <div className="enquiry enquiry-sent" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <span className="enquiry-check" aria-hidden="true">
          <Check size={22} />
        </span>
        <h3>Message sent.</h3>
        <p>
          Thanks, {status.name}. It&apos;s in my inbox, and I&apos;ll reply to <strong>{status.email}</strong>.
        </p>
        <button type="button" className="btn btn-ghost" onClick={reset}>
          Send another
        </button>
      </div>
    );
  }

  const describe = (f: EnquiryField, hint?: boolean) =>
    [hint ? id(`${f}-hint`) : null, errors[f] ? id(`${f}-error`) : null].filter(Boolean).join(" ") || undefined;
  const err = (f: EnquiryField) =>
    errors[f] ? (
      <p className="field-error" id={id(`${f}-error`)}>
        {errors[f]}
      </p>
    ) : null;
  const left = LIMITS.message.max - values.message.length;

  return (
    <form ref={formRef} className="enquiry" onSubmit={submit} noValidate aria-labelledby={id("title")}>
      <div className="enquiry-head">
        <h3 id={id("title")}>Send an enquiry</h3>
        <span>* required</span>
      </div>

      <div className="enquiry-row">
        <div className={`field ${errors.name ? "is-invalid" : ""}`}>
          <label htmlFor={id("name")}>
            <span>01</span> Name *
          </label>
          <input
            id={id("name")}
            name="name"
            type="text"
            autoComplete="name"
            maxLength={LIMITS.name.max + 20}
            value={values.name}
            onChange={onChange("name")}
            onBlur={onBlur("name")}
            aria-invalid={!!errors.name}
            aria-describedby={describe("name")}
            aria-required="true"
          />
          {err("name")}
        </div>
        <div className={`field ${errors.email ? "is-invalid" : ""}`}>
          <label htmlFor={id("email")}>
            <span>02</span> Email *
          </label>
          <input
            id={id("email")}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            value={values.email}
            onChange={onChange("email")}
            onBlur={onBlur("email")}
            aria-invalid={!!errors.email}
            aria-describedby={describe("email")}
            aria-required="true"
          />
          {err("email")}
        </div>
      </div>

      <div className={`field ${errors.company ? "is-invalid" : ""}`}>
        <label htmlFor={id("company")}>
          <span>03</span> Company or organisation
        </label>
        <input
          id={id("company")}
          name="company"
          type="text"
          autoComplete="organization"
          value={values.company}
          onChange={onChange("company")}
          onBlur={onBlur("company")}
          aria-invalid={!!errors.company}
          aria-describedby={describe("company")}
        />
        {err("company")}
      </div>

      <fieldset className={`field ${errors.type ? "is-invalid" : ""}`} aria-describedby={errors.type ? id("type-error") : undefined}>
        <legend>
          <span>04</span> What&apos;s this about? *
        </legend>
        <div className="chips">
          {ENQUIRY_TYPES.map((t) => (
            <label key={t.value} className="chip">
              <input
                type="radio"
                name="type"
                value={t.value}
                checked={values.type === t.value}
                onChange={onChange("type")}
                aria-invalid={!!errors.type}
              />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
        {err("type")}
      </fieldset>

      {project && (
        <div className="enquiry-row enquiry-reveal">
          <div className={`field ${errors.budget ? "is-invalid" : ""}`}>
            <label htmlFor={id("budget")}>
              <span>05</span> Budget
            </label>
            <select id={id("budget")} name="budget" value={values.budget} onChange={onChange("budget")} aria-describedby={describe("budget")}>
              <option value="">Prefer not to say</option>
              {BUDGETS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            {err("budget")}
          </div>
          <div className={`field ${errors.timeline ? "is-invalid" : ""}`}>
            <label htmlFor={id("timeline")}>
              <span>06</span> Timeline
            </label>
            <select id={id("timeline")} name="timeline" value={values.timeline} onChange={onChange("timeline")} aria-describedby={describe("timeline")}>
              <option value="">Not decided</option>
              {TIMELINES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {err("timeline")}
          </div>
        </div>
      )}

      <div className={`field ${errors.message ? "is-invalid" : ""}`}>
        <label htmlFor={id("message")}>
          <span>{project ? "07" : "05"}</span> Message *
        </label>
        <textarea
          id={id("message")}
          name="message"
          rows={6}
          data-lenis-prevent
          placeholder={PLACEHOLDER[values.type]}
          value={values.message}
          onChange={onChange("message")}
          onBlur={onBlur("message")}
          aria-invalid={!!errors.message}
          aria-describedby={describe("message", true)}
          aria-required="true"
        />
        <div className="field-meta">
          {err("message") ?? <span />}
          <span id={id("message-hint")} className={left < 0 ? "is-over" : ""} aria-live={left < 200 ? "polite" : "off"}>
            {values.message.trim().length < LIMITS.message.min
              ? `${LIMITS.message.min}+ characters`
              : `${left.toLocaleString("en-IN")} left`}
          </span>
        </div>
      </div>

      {/* Left empty by people; bots that fill every field give themselves away. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor={id("website")}>Website</label>
        <input ref={honeypot} id={id("website")} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <p className="enquiry-summary" role="alert">
        {Object.values(errors).some(Boolean) ? summary : ""}
      </p>

      {status.kind === "error" && (
        <div className="enquiry-error" role="alert">
          <p>{status.message}</p>
          <a className="btn btn-ghost" href={mailtoFor(values)}>
            Email it instead
          </a>
        </div>
      )}

      <div className="enquiry-foot">
        <button type="submit" className="btn btn-send" disabled={status.kind === "sending"} aria-busy={status.kind === "sending"}>
          {status.kind === "sending" ? (
            <>
              <i className="spinner" aria-hidden="true" /> Sending…
            </>
          ) : (
            <>
              Send enquiry <ArrowRight size={16} />
            </>
          )}
        </button>
        <p>
          Goes straight to my inbox. I reply from <a href={`mailto:${profile.email}`}>{profile.email}</a>.
        </p>
      </div>
    </form>
  );
}
