"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Currency = "AED" | "USD";

export function RevenueCalculator() {
  const [currency, setCurrency] = useState<Currency>("AED");
  const [leads, setLeads] = useState(80);
  const [dealValue, setDealValue] = useState(5500);
  const [closeRate, setCloseRate] = useState(18);

  function handleCurrencySwitch(next: Currency) {
    if (next === currency) return;
    setCurrency(next);
    // Round cleanly to nearest 50 so HTML5 number input stays valid
    setDealValue((prev) =>
      next === "USD"
        ? Math.max(100, Math.round(prev / 3.67 / 50) * 50)
        : Math.round((prev * 3.67) / 50) * 50
    );
  }

  const currentRevenue = leads * dealValue * (closeRate / 100);
  const estimatedLost = Math.round(currentRevenue * 0.4);
  const conservativeRecovery = Math.round(estimatedLost * 0.2);
  const optimisticRecovery = Math.round(estimatedLost * 0.4);

  const fmt = (val: number) =>
    currency === "AED"
      ? `AED ${val.toLocaleString("en-US")}`
      : `$${val.toLocaleString("en-US")}`;

  const leadsPct = ((leads - 5) / (500 - 5)) * 100;
  const closePct = ((closeRate - 1) / (80 - 1)) * 100;

  return (
    <section id="calculator" className="bg-[#0D1117] py-20 text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Copy */}
        <div className="lg:col-span-5">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#16C784]" />
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
              REVENUE CALCULATOR
            </p>
          </div>

          <h2 className="font-display mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
            What Is Manual Follow-Up Actually Costing You?
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[#94A3B8]">
            Slow replies after hours, forgotten WhatsApp DMs, and cold CRM leads quietly drain
            revenue every month. Dial in your current numbers to see what automated speed-to-lead
            recovers.
          </p>

          <div className="mt-7 inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1">
            {(["AED", "USD"] as Currency[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleCurrencySwitch(c)}
                className={`cs-transition rounded-full px-4 py-1.5 text-xs font-bold ${
                  currency === c
                    ? "bg-[#DCF263] text-[#0D1117]"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Right Interactive Card */}
        <div className="rounded-3xl bg-white p-6 text-[#0D1117] shadow-2xl sm:p-8 lg:col-span-7">
          <div className="space-y-6">
            {/* Slider 1: Monthly Leads */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="calc-leads" className="font-semibold text-[#0D1117]">
                  Monthly new leads
                </label>
                <span className="font-display text-lg font-extrabold text-[#0D1117]">
                  {leads}
                </span>
              </div>
              <input
                id="calc-leads"
                type="range"
                min={5}
                max={500}
                value={leads}
                onChange={(e) => setLeads(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #16C784 ${leadsPct}%, #E2E8F0 ${leadsPct}%)`,
                }}
                className="cs-slider mt-3 w-full"
              />
            </div>

            {/* Input 2: Average Deal Value */}
            <div>
              <div className="flex items-center justify-between gap-4 text-sm">
                <label htmlFor="calc-deal" className="font-semibold text-[#0D1117]">
                  Average deal / booking value ({currency})
                </label>
                <input
                  id="calc-deal"
                  type="number"
                  min={100}
                  step={1}
                  value={dealValue}
                  onChange={(e) => setDealValue(Math.max(100, Number(e.target.value) || 100))}
                  className="w-36 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-2 text-right font-display text-base font-bold text-[#0D1117] focus:border-[#16C784] focus:outline-none"
                />
              </div>
            </div>

            {/* Slider 3: Close Rate */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="calc-close" className="font-semibold text-[#0D1117]">
                  Current close rate
                </label>
                <span className="font-display text-lg font-extrabold text-[#0D1117]">
                  {closeRate}%
                </span>
              </div>
              <input
                id="calc-close"
                type="range"
                min={1}
                max={80}
                value={closeRate}
                onChange={(e) => setCloseRate(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #16C784 ${closePct}%, #E2E8F0 ${closePct}%)`,
                }}
                className="cs-slider mt-3 w-full"
              />
            </div>
          </div>

          {/* Readouts */}
          <div className="mt-7 space-y-3">
            <div className="rounded-2xl border border-[#E24B4A]/30 bg-[#E24B4A]/8 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#E24B4A]">
                ESTIMATED MONTHLY REVENUE LOST TO SLOW / MISSED FOLLOW-UP
              </p>
              <p className="font-display mt-1 text-3xl font-extrabold text-[#E24B4A]">
                {fmt(estimatedLost)}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#16C784]/30 bg-[#16C784]/10 p-4">
                <p className="text-xs font-semibold text-[#525E71]">
                  Conservative recovery (20%)
                </p>
                <p className="font-display mt-1 text-2xl font-extrabold text-[#0D1117]">
                  {fmt(conservativeRecovery)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#16C784]/45 bg-[#16C784]/15 p-4">
                <p className="text-xs font-semibold text-[#525E71]">
                  Optimistic recovery (40%)
                </p>
                <p className="font-display mt-1 text-2xl font-extrabold text-[#0D1117]">
                  {fmt(optimisticRecovery)}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-[#525E71]">
            * Estimate based on standard 40% pipeline leakage from delayed lead follow-up. Actual
            results depend on industry and lead quality.
          </p>

          <Link
            href="/book"
            className="cs-transition mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#0D1117] px-6 py-4 text-sm font-bold text-[#DCF263] hover:bg-[#1a2230]"
          >
            Book My Audit and See the Real Number
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
