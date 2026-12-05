"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Loader2 } from "lucide-react";
import {
  captureAttribution,
  generateEventId,
  trackMetaPixelEvent,
  type AttributionData,
} from "@/lib/attribution";

const COUNTRY_CODES = [
  { code: "+971", flag: "🇦🇪" },
  { code: "+966", flag: "🇸🇦" },
  { code: "+974", flag: "🇶🇦" },
  { code: "+973", flag: "🇧🇭" },
  { code: "+965", flag: "🇰🇼" },
  { code: "+968", flag: "🇴🇲" },
  { code: "+44", flag: "🇬🇧" },
  { code: "+1", flag: "🇺🇸" },
];

interface LeadFormProps {
  onOpenPrivacy: () => void;
}

export function LeadForm({ onOpenPrivacy }: LeadFormProps) {
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("+971");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [attribution, setAttribution] = useState<AttributionData | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setAttribution(captureAttribution());
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!consent) {
      setError("Please accept the privacy policy to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const normalizedPhone = phoneLocal.trim().startsWith("+")
        ? phoneLocal.trim()
        : `${countryCode} ${phoneLocal.trim()}`;

      const eventId = generateEventId();
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone: normalizedPhone,
          email,
          company,
          message,
          consent,
          website_hp: honeypot,
          event_id: eventId,
          ...(attribution ?? captureAttribution()),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        trackMetaPixelEvent("Lead", { content_name: "hero_callback_form" }, eventId);
        setSubmitted(true);
      }
    } catch {
      setError("Network error. Please try again or reach us on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-[#DCF263]/40 bg-[#DCF263]/10 p-6 text-white">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#DCF263]" />
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Request Logged in Cosmoshift
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
              Thank you, {fullName}. Our Dubai team will reach out via WhatsApp or email shortly.
            </p>
            <div className="mt-4">
              <Link
                href="/book"
                className="cs-transition inline-flex items-center justify-center rounded-full bg-[#DCF263] px-5 py-2 text-xs font-semibold text-[#050811] hover:bg-[#CFE650]"
              >
                Or pick a time slot now &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
      <input
        type="text"
        name="website_hp"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div>
        <label htmlFor="cs-full-name" className="mb-1 block text-xs font-medium text-[#94A3B8]">
          Full Name <span className="text-[#DCF263]">*</span>
        </label>
        <input
          id="cs-full-name"
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your name"
          className="w-full rounded-lg border border-white/10 bg-[#050811]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="cs-phone" className="mb-1 block text-xs font-medium text-[#94A3B8]">
          Phone / WhatsApp <span className="text-[#DCF263]">*</span>
        </label>
        <div className="flex rounded-lg border border-white/10 bg-[#050811]/80 focus-within:border-[#DCF263]">
          <div className="relative flex items-center border-r border-white/10">
            <select
              id="cs-country-code"
              name="country_code"
              aria-label="Country dial code"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="appearance-none bg-transparent py-2.5 pl-3 pr-7 text-sm font-medium text-white focus:outline-none"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#0B101E] text-white">
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
          </div>
          <input
            id="cs-phone"
            type="tel"
            required
            value={phoneLocal}
            onChange={(e) => setPhoneLocal(e.target.value)}
            placeholder="56 747 4001"
            className="w-full rounded-r-lg bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="cs-email" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Work Email <span className="text-[#DCF263]">*</span>
          </label>
          <input
            id="cs-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="w-full rounded-lg border border-white/10 bg-[#050811]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="cs-company" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Company <span className="text-slate-500">(optional)</span>
          </label>
          <input
            id="cs-company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Your company"
            className="w-full rounded-lg border border-white/10 bg-[#050811]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="cs-message" className="mb-1 block text-xs font-medium text-[#94A3B8]">
          What should we automate?
        </label>
        <textarea
          id="cs-message"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="CRM sync, WhatsApp follow-ups, n8n workflows..."
          className="w-full resize-none rounded-lg border border-white/10 bg-[#050811]/80 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 pt-0.5">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#050811] accent-[#DCF263]"
        />
        <span className="text-xs leading-snug text-[#94A3B8]">
          I agree to Cosmoshift storing my details to respond.{" "}
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="font-medium text-white underline hover:text-[#DCF263]"
          >
            Privacy Policy
          </button>
        </span>
      </label>

      {error ? (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="cs-transition flex w-full items-center justify-center gap-2 rounded-lg bg-[#DCF263] px-5 py-3 text-sm font-semibold text-[#050811] hover:bg-[#CFE650] disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending...
          </>
        ) : (
          "Request Strategy Call"
        )}
      </button>
    </form>
  );
}
