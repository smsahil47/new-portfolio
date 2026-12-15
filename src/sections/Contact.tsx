import { useRef, useState } from "react";
import CircuitBackdrop from "../components/CircuitBackdrop";
import EnquiryForm from "../components/EnquiryForm";
import { ArrowUpRight, Check, Copy } from "../components/Icons";
import { profile } from "../data/profile";
import { useClock, useReveal } from "../lib/hooks";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function Contact() {
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const time = useClock(profile.timezone);
  useReveal(ref);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section ref={ref} id="contact" className="contact" data-tone="dark" aria-labelledby="contact-title" tabIndex={-1}>
      <CircuitBackdrop keepOut={[".contact-side"]} reactive />
      <div className="contact-inner">
        <div className="contact-side">
          <span className="eyebrow" data-reveal="fade">
            06 — Contact
          </span>
          <h2 id="contact-title" className="contact-title" data-reveal>
            Tell me what you&apos;re building.
          </h2>
          <p className="contact-lede" data-reveal data-delay="0.05">
            A product, a website, a contract, or a role on your team. Send the details and they land in my inbox. If
            it&apos;s a fit, we&apos;ll set up a call.
          </p>

          <dl className="contact-channels" data-reveal data-delay="0.1">
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
                <button
                  type="button"
                  className="contact-copy"
                  onClick={copy}
                  aria-label={copied ? "Email address copied" : "Copy email address"}
                  title={copied ? "Copied" : "Copy"}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </dd>
            </div>
            <div>
              <dt>LinkedIn</dt>
              <dd>
                <a href={profile.links.linkedin} {...external}>
                  in/smsahil47 <ArrowUpRight size={13} />
                </a>
              </dd>
            </div>
            <div>
              <dt>GitHub</dt>
              <dd>
                <a href={profile.links.github} {...external}>
                  smsahil47 <ArrowUpRight size={13} />
                </a>
              </dd>
            </div>
            <div>
              <dt>Résumé</dt>
              <dd>
                <a href={profile.links.resume} {...external}>
                  PDF <ArrowUpRight size={13} />
                </a>
              </dd>
            </div>
            <div>
              <dt>Local time</dt>
              <dd>
                <time>{time.slice(0, 5)}</time> IST · Udupi, India
              </dd>
            </div>
          </dl>

          <p className="contact-status" data-reveal data-delay="0.15">
            <i aria-hidden="true" />
            Open to full-stack roles and freelance projects
          </p>
        </div>

        <div className="contact-form" data-reveal data-delay="0.1">
          <EnquiryForm />
        </div>
      </div>
    </section>
  );
}
