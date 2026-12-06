import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CosmoshiftLogo } from "@/components/CosmoshiftLogo";

export const metadata = {
  title: "Data Deletion Instructions",
  description: "How to request deletion of your contact or Meta-linked data from Cosmoshift.",
  alternates: {
    canonical: "/data-deletion",
  },
};

export default function DataDeletionPage() {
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
        <p className="font-mono text-xs uppercase tracking-widest text-[#16C784]">Compliance</p>
        <h1 className="font-display mt-2 text-3xl font-bold text-white sm:text-4xl">
          User Data Deletion Instructions
        </h1>

        <div className="mt-8 rounded-2xl border border-white/10 bg-[#0D1117] p-6 text-sm leading-relaxed text-slate-300">
          <p>
            If you submitted a lead form, booked a Strategy Call, or interacted with Cosmoshift via
            Meta / WhatsApp / Instagram integrations and would like all associated data permanently
            removed:
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5">
            <li>
              Send an email to{" "}
              <a href="mailto:cosmoshift8@gmail.com" className="font-semibold text-[#DCF263] underline">
                cosmoshift8@gmail.com
              </a>{" "}
              with the subject line <strong>&ldquo;Data Deletion Request&rdquo;</strong>.
            </li>
            <li>Include the email address or phone/WhatsApp number used in your submission.</li>
            <li>
              Our team will erase all matching records from our database and confirm completion
              within 48 hours.
            </li>
          </ol>
        </div>
      </main>
    </div>
  );
}
