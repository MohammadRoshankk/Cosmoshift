import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CosmoshiftLogo } from "@/components/CosmoshiftLogo";

export const metadata = {
  title: "Privacy Policy",
  description: "How Cosmoshift collects, stores, and protects your business contact and attribution data.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#94A3B8]">Last updated: December 2026 &middot; Cosmoshift, Dubai, UAE</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-300">
          <section className="rounded-2xl border border-white/10 bg-[#0D1117] p-6">
            <h2 className="font-display text-lg font-semibold text-white">1. Information We Collect</h2>
            <p className="mt-2">
              When you request an AI Strategy Call, interact with our Voice or Chat assistant, or
              book a calendar slot, we collect your name, work email, phone/WhatsApp number, company
              name, automation notes, and advertising attribution parameters (such as UTM tags,
              GCLID, FBCLID, and browser cookies `_fbp`/`_fbc`).
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#0D1117] p-6">
            <h2 className="font-display text-lg font-semibold text-white">2. How We Use Information</h2>
            <p className="mt-2">
              Your details are used solely by Cosmoshift to respond to your enquiry, prepare and
              confirm your Strategy Call, deliver requested automation services, and measure
              advertising conversion performance (including via Google Ads and Meta Conversions API).
              We never sell or rent your personal data.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#0D1117] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              3. Data Storage, Security &amp; Your Rights
            </h2>
            <p className="mt-2">
              Submissions are stored securely in encrypted Supabase infrastructure. You can request
              access to, correction of, or deletion of your data at any time by following our{" "}
              <Link href="/data-deletion" className="font-semibold text-[#DCF263] underline">
                Data Deletion Instructions
              </Link>{" "}
              or emailing{" "}
              <a href="mailto:cosmoshift8@gmail.com" className="font-semibold text-[#16C784] underline">
                cosmoshift8@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
