import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CosmoshiftLogo } from "@/components/CosmoshiftLogo";

export const metadata = {
  title: "Terms of Service",
  description: "Terms of service for Cosmoshift AI automation consultations and systems.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#050811] text-[#F8FAFC]">
      <header className="border-b border-white/10 bg-[#0D1117]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" aria-label="Cosmoshift Home">
            <CosmoshiftLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-widest text-[#16C784]">Legal</p>
        <h1 className="font-display mt-2 text-3xl font-bold text-white sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[#94A3B8]">Last updated: December 2026 &middot; Cosmoshift, Dubai, UAE</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-300">
          <section className="rounded-2xl border border-white/10 bg-[#0D1117] p-6">
            <h2 className="font-display text-lg font-semibold text-white">1. Consultation &amp; Scope</h2>
            <p className="mt-2">
              Free AI Strategy Calls and audits are exploratory sessions designed to assess workflow
              automation opportunities. Implementation timelines, deliverables, and fees are governed
              by a mutually signed Statement of Work and mutual NDA.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#0D1117] p-6">
            <h2 className="font-display text-lg font-semibold text-white">2. Platform Compliance</h2>
            <p className="mt-2">
              All WhatsApp Business, Instagram DM, CRM, and voice automations deployed by Cosmoshift
              are configured to follow official API guidelines (including Meta Graph API and WhatsApp
              Business Platform policies).
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#0D1117] p-6">
            <h2 className="font-display text-lg font-semibold text-white">3. Contact</h2>
            <p className="mt-2">
              Questions regarding these terms can be sent to{" "}
              <a href="mailto:cosmoshift8@gmail.com" className="font-semibold text-[#DCF263] underline">
                cosmoshift8@gmail.com
              </a>{" "}
              or via phone/WhatsApp at +971 56 747 4001.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
