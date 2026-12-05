"use client";

import React from "react";
import { X } from "lucide-react";

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyModal({ open, onClose }: PrivacyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#15314B]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DDE4EB] bg-white p-6 text-[#2B2F36] shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close privacy policy"
          className="cs-transition absolute right-4 top-4 rounded-full p-2 text-[#6B7A8C] hover:bg-[#F6F8FA] hover:text-[#1C3F60]"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7A8C]">
          Legal &amp; Data Protection
        </p>
        <h2
          id="privacy-modal-title"
          className="font-display mt-1 text-2xl font-medium text-[#1C3F60]"
        >
          Cosmoshift Privacy Policy
        </h2>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#2B2F36]">
          <p>
            <strong>1. Information We Collect:</strong> When you request a strategy call or book a
            time slot with Cosmoshift, we collect your name, work email, phone/WhatsApp number,
            company name, project notes, and campaign attribution parameters (such as UTM tags or
            GCLID) solely to respond to your enquiry and prepare your consultation.
          </p>
          <p>
            <strong>2. How We Use Your Data:</strong> Your details are used exclusively by the
            Cosmoshift team to schedule your strategy call, follow up via email or WhatsApp, and
            measure advertising effectiveness. We never sell or rent your data to third parties.
          </p>
          <p>
            <strong>3. Storage &amp; Security:</strong> Submissions are stored securely in our
            encrypted database. You may request access to, correction of, or deletion of your
            personal data at any time by emailing{" "}
            <a
              href="mailto:cosmoshift8@gmail.com"
              className="font-medium text-[#1C3F60] underline"
            >
              cosmoshift8@gmail.com
            </a>
            .
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <a
            href="/privacy"
            className="text-xs font-medium text-[#1C3F60] underline hover:text-[#15314B]"
          >
            View full Privacy Policy &rarr;
          </a>
          <button
            type="button"
            onClick={onClose}
            className="cs-transition rounded-full bg-[#1C3F60] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#15314B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
