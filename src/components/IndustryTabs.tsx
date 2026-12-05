"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const INDUSTRIES = [
  {
    id: "real-estate",
    label: "Real Estate",
    tag: "AI Receptionist + DM Setter",
    problem:
      "Property portal and Instagram leads arrive at all hours across Dubai. When callbacks take hours, motivated buyers book viewings with competing brokerages.",
    fix: "Cosmoshift responds via WhatsApp, IG DM, or voice in seconds (EN/AR), qualifies budget and community interest, and books viewings straight into your CRM.",
  },
  {
    id: "healthcare",
    label: "Healthcare Clinics",
    tag: "AI Receptionist + Reputation Engine",
    problem:
      "Patients call after clinic hours and book elsewhere. Reception gets overwhelmed while no-shows and uncollected Google reviews pile up.",
    fix: "Our AI Receptionist answers 24/7, books appointments directly into your clinic schedule, sends WhatsApp reminders, and automates 5-star review follow-ups.",
  },
  {
    id: "salons",
    label: "Salons & Aesthetics",
    tag: "DM Setter Engine + Reviews",
    problem:
      "Instagram and WhatsApp booking DMs sit unanswered between appointments while prime chairs stay empty and repeat bookings slip.",
    fix: "Official Meta Graph API DM Setter handles enquiries and locks in bookings 24/7 inside IG & WhatsApp, while Reputation Engine builds 5-star Google trust.",
  },
  {
    id: "agencies",
    label: "Agencies & B2B",
    tag: "CRM Agents + Lead Revival",
    problem:
      "High-value retainers stall because teams spend billable hours copying data into CRMs, chasing proposals, and forgetting old pipeline leads.",
    fix: "Automated n8n & CRM pipelines qualify inbound enquiries, sync proposals and invoices, and revive dormant contacts on a compliant schedule.",
  },
  {
    id: "local-services",
    label: "Local Services",
    tag: "AI Receptionist + WhatsApp Ops",
    problem:
      "A single missed call at 7 PM or on weekends means a lost maintenance, fit-out, or home service job that goes straight to the next listing.",
    fix: "AI Receptionist answers every call, captures job location and urgency, dispatches your field team on WhatsApp, and triggers post-job invoicing.",
  },
  {
    id: "ecommerce",
    label: "E-Commerce",
    tag: "DM Setter + Retention Flows",
    problem:
      "Shoppers abandon carts waiting for sizing, delivery, or COD answers, and past buyers rarely receive timely reorder reminders.",
    fix: "Instant WhatsApp & IG DM product support answers questions in seconds, recovers abandoned carts automatically, and runs repeat-purchase flows.",
  },
];

export function IndustryTabs() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % INDUSTRIES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const current = INDUSTRIES[activeIndex];

  return (
    <section id="industries" className="bg-white py-20 text-[#0D1117]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="h-px w-6 bg-[#16C784]" />
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
            BUILT FOR YOUR WORLD
          </p>
        </div>
        <h2 className="font-display mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-[#0D1117] sm:text-4xl">
          Built for Businesses That Can&apos;t Afford to Miss a Lead.
        </h2>

        {/* Tab Pills */}
        <div className="mt-8 flex flex-wrap gap-2">
          {INDUSTRIES.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setPaused(true);
                }}
                className={`cs-transition rounded-full border px-4 py-2 text-xs font-semibold sm:text-sm ${
                  active
                    ? "border-[#0D1117] bg-[#0D1117] text-[#DCF263]"
                    : "border-[#E2E8F0] bg-[#F7F8FA] text-[#525E71] hover:border-[#0D1117]/30 hover:text-[#0D1117]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Active Industry Split Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="mt-6 grid grid-cols-1 overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#F7F8FA] md:grid-cols-2"
          >
            <div className="border-b border-[#E2E8F0] p-7 sm:p-9 md:border-b-0 md:border-r">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#E24B4A]">
                <AlertCircle className="h-4 w-4" />
                THE PROBLEM
              </div>
              <h3 className="font-display mt-3 text-xl font-bold text-[#0D1117]">
                {current.label} Bottleneck
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[#525E71]">
                {current.problem}
              </p>
            </div>

            <div className="bg-white p-7 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#16C784]">
                  <CheckCircle2 className="h-4 w-4" />
                  THE COSMOSHIFT FIX
                </span>
                <span className="rounded-full bg-[#F3FBDC] px-3 py-1 text-[11px] font-semibold text-[#0D1117]">
                  {current.tag}
                </span>
              </div>
              <h3 className="font-display mt-3 text-xl font-bold text-[#0D1117]">
                24/7 Autonomous Resolution
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[#525E71]">{current.fix}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
