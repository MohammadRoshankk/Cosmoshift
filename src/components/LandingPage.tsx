"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Globe,
  Lock,
  Mail,
  Mic,
  Phone,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { CosmoshiftLogo } from "./CosmoshiftLogo";
import { FloatingPillNav } from "./FloatingPillNav";
import { IndustryTabs } from "./IndustryTabs";
import { RevenueCalculator } from "./RevenueCalculator";
import { WorksAndReviewsSection } from "./WorksAndReviewsSection";
import { LeadForm } from "./LeadForm";
import { PrivacyModal } from "./PrivacyModal";
import { CookieBanner } from "./CookieBanner";
import { FloatingDock } from "./FloatingDock";
import { trackMetaPixelEvent } from "@/lib/attribution";

const Hero3DCanvas = dynamic(
  () => import("./Hero3DCanvas").then((mod) => mod.Hero3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center sm:h-[420px] lg:h-[500px]">
        <div className="h-44 w-44 animate-pulse rounded-full bg-[radial-gradient(circle,rgba(22,199,132,0.28),transparent_70%)]" />
      </div>
    ),
  }
);

const VoiceOrbModal = dynamic(
  () => import("./VoiceOrbModal").then((mod) => mod.VoiceOrbModal),
  { ssr: false }
);

const STACK_LOGOS = [
  "Meta Tech Provider",
  "WhatsApp Business API",
  "n8n",
  "HubSpot",
  "Zoho CRM",
  "Supabase",
  "Next.js",
  "OpenAI",
];

const IMPACT_STATS = [
  { value: "60%+", label: "Routine tasks automated" },
  { value: "< 10s", label: "Lead & DM response time" },
  { value: "24/7", label: "Autonomous availability" },
  { value: "3–7 days", label: "Average core launch" },
];

const MANUAL_COSTS = [
  {
    title: "A lead calls after hours.",
    desc: "They book your competitor before your team opens at 9 AM.",
  },
  {
    title: "A DM comes in at midnight.",
    desc: "You reply the next morning. By then, the buyer has moved on.",
  },
  {
    title: "A past client goes cold.",
    desc: "You meant to follow up in your CRM, but busywork got in the way.",
  },
  {
    title: "A happy client leaves without a review.",
    desc: "Your next local prospect searches Google and picks someone else.",
  },
  {
    title: "You run ads. Leads come in.",
    desc: "No one follows up fast enough, so paid acquisition budget leaks.",
  },
  {
    title: "You chase every booking manually.",
    desc: "Hours lost daily to copy-pasting and scheduling a system should handle.",
  },
];

const PROCESS_STEPS = [
  {
    num: "01",
    duration: "30 minutes",
    title: "Book Your Free AI Audit",
    desc: "A working session to map your tools, lead sources, and where hours or revenue are leaking.",
  },
  {
    num: "02",
    duration: "3–7 business days",
    title: "We Build & Configure Your Systems",
    desc: "Cosmoshift & partner engineers deploy your AI agents, CRM sync, and WhatsApp/DM flows.",
  },
  {
    num: "03",
    duration: "Ongoing (Automated)",
    title: "Your Business Runs Smarter",
    desc: "Your systems handle calls, DMs, follow-ups, and reporting 24/7 while you focus on growth.",
    pulse: true,
  },
];

const AI_SYSTEMS = [
  {
    tag: "VOICE AI",
    title: "AI Receptionist",
    desc: "Handles inbound calls 24/7, qualifies leads in English or Arabic, and books appointments straight into your calendar.",
    target: "For teams losing clients to unanswered calls.",
    hasVoiceDemo: true,
  },
  {
    tag: "META TECH PROVIDER",
    title: "DM Setter Engine",
    desc: "Sorts real buyers from noise, nurtures warm enquiries, and books calls directly inside Instagram & WhatsApp DMs.",
    target: "Built on official Meta Graph APIs with zero ban risk.",
  },
  {
    tag: "PIPELINE RECOVERY",
    title: "Lead Revival Agent",
    desc: "Finds hidden revenue in your ignored CRM inbox by re-engaging dormant leads on a compliant schedule.",
    target: "For databases with untouched enquiries going stale.",
  },
  {
    tag: "GOOGLE REVIEWS",
    title: "Reputation Engine",
    desc: "Automates post-visit follow-ups and WhatsApp invoicing—routing happy clients to leave 5-star Google reviews.",
    target: "For local & service brands growing organic trust.",
  },
];

const ENTERPRISE_AGENTS = [
  {
    tag: "WORKFLOWS",
    title: "n8n, Make & Custom APIs",
    desc: "Resilient multi-step automations with structured retries, error alerts, and clean GCLID/UTM tracking.",
  },
  {
    tag: "CRM ARCHITECTURE",
    title: "Sales & CRM Agents",
    desc: "Two-way sync across HubSpot, Zoho, Pipedrive, GoHighLevel, Salesforce, and Supabase—never lose context.",
  },
  {
    tag: "BACK-OFFICE & DOCS",
    title: "Finance & Document Agents",
    desc: "Extract PDF/invoice fields, automate reconciliation, and send executive digests with human approval gates.",
  },
];

const DIGITAL_PRODUCTS = [
  {
    icon: Globe,
    title: "Web Applications & Websites",
    desc: "High-converting marketing sites, custom client portals, e-commerce storefronts, and real-time operational dashboards built on Next.js.",
  },
  {
    icon: Smartphone,
    title: "Mobile Applications",
    desc: "Mobile-first iOS and Android products engineered for customer retention, loyalty memberships, and field operations.",
  },
];

const SECURITY_PILLARS = [
  {
    title: "NDA on Day One",
    desc: "Signed mutual NDA before any workflow or data connection.",
  },
  {
    title: "Human-in-the-Loop",
    desc: "Sensitive actions can require explicit human approval.",
  },
  {
    title: "Your Cloud, Your Control",
    desc: "Runs inside your n8n, Supabase, or private cloud stack.",
  },
  {
    title: "AES-256 & Role-Based",
    desc: "Encrypted in transit and at rest with scoped permissions.",
  },
];

const COMPARISON_ROWS = [
  {
    without: "After-hours calls go to voicemail and book competitors",
    with: "AI Receptionist answers, qualifies, and books 24/7",
  },
  {
    without: "Instagram & WhatsApp DMs pile up overnight",
    with: "DM Setter replies and books calls in under 90 seconds",
  },
  {
    without: "Paid ad leads sit untouched in spreadsheets or CRM",
    with: "Lead Revival & CRM Agents route and follow up automatically",
  },
  {
    without: "Happy clients leave without leaving a Google review",
    with: "Reputation Engine automates review & feedback requests",
  },
  {
    without: "Outdated website or disconnected mobile tools slow trust",
    with: "Modern Next.js web & mobile systems wired to your stack",
  },
];

const FAQS = [
  {
    q: "How long does the free AI audit call take?",
    a: "Exactly 30 minutes. No slide deck or hard sales pitch—it's a focused working conversation about your tools, bottlenecks, and quickest ROI wins.",
  },
  {
    q: "Do you build on official WhatsApp & Instagram APIs?",
    a: "Yes. Through our Engine Room partnership, DM Setter flows run on official Meta Graph APIs and WhatsApp Business API in both English and Arabic—with zero ban risk.",
  },
  {
    q: "Can you integrate with our existing CRM and accounting tools?",
    a: "Yes. We connect HubSpot, Zoho CRM, Pipedrive, GoHighLevel, Salesforce, Supabase, Google Workspace, and custom APIs without forcing a rip-and-replace migration.",
  },
  {
    q: "Will an AI agent have unchecked control over our systems?",
    a: "No. Permissions are strictly scoped to each task, and sensitive actions (such as refunds, payouts, or external approvals) can be configured for human-in-the-loop sign-off.",
  },
  {
    q: "How quickly do systems go live?",
    a: "Most core AI Receptionist, DM Setter, and CRM workflows go live in 3 to 7 business days. Custom web platforms or mobile apps follow a milestone delivery schedule.",
  },
  {
    q: "Can Cosmoshift also build our custom website or mobile app?",
    a: "Yes. Alongside AI agents and workflow automation, our joint delivery team builds Next.js web applications, client portals, e-commerce sites, and mobile apps.",
  },
  {
    q: "What happens after the audit if we don't move forward?",
    a: "Nothing—no spam or aggressive follow-up. You leave with a clear map of what can be automated and what ROI to expect.",
  },
];

export function LandingPage() {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [voiceOrbOpen, setVoiceOrbOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050811] text-[#F8FAFC]">
      <FloatingPillNav />

      <main>
        {/* 1. Futuristic Full-Bleed 3D Hero Section */}
        <section
          id="hero"
          className="relative flex min-h-[88vh] items-center overflow-hidden bg-[#000000] pb-20 pt-32 sm:min-h-[94vh] sm:pb-24 sm:pt-36"
        >
          {/* Full-bleed 3D AI Figure blended edge-to-edge */}
          <Hero3DCanvas />

          {/* 48px grid + directional scrim (matches reference left-to-right fade) */}
          <div
            className="cs-grid-bg pointer-events-none absolute inset-0 z-[1] opacity-75"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 z-[2] bg-[linear-gradient(180deg,rgba(5,8,17,0.92)_0%,rgba(5,8,17,0.88)_55%,rgba(5,8,17,0.72)_100%)] md:bg-[linear-gradient(105deg,rgba(5,8,17,1)_0%,rgba(5,8,17,0.96)_34%,rgba(5,8,17,0.48)_58%,rgba(5,8,17,0.05)_100%)]"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Left Copy Column */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[580px]"
            >
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-[#DCF263]" />
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#DCF263]">
                  AI SYSTEMS &amp; DIGITAL INFRASTRUCTURE &middot; DUBAI
                </p>
              </div>

              <h1 className="font-display mt-5 text-[38px] font-extrabold leading-[0.98] tracking-[-0.025em] text-white sm:text-[54px] lg:text-[66px]">
                Your Business Deserves to Run{" "}
                <span className="text-[#16C784]">Without You</span>{" "}
                in the Room.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-[1.7] text-white/75 sm:text-[17px]">
                Cosmoshift pairs Dubai-grade enterprise workflow automation with{" "}
                <strong className="font-semibold text-white">The Engine Room</strong> partner
                systems—deploying 24/7 AI voice receptionists, WhatsApp &amp; IG DM setters, CRM
                agents, and custom web &amp; mobile products.
              </p>

              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  href="/book"
                  className="cs-transition inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16C784] px-6 py-3.5 text-sm font-bold text-[#0D1117] shadow-[0_0_28px_rgba(22,199,132,0.35)] hover:bg-[#20E89C] sm:w-auto"
                >
                  Book My Free AI Audit
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <button
                  type="button"
                  onClick={() => setVoiceOrbOpen(true)}
                  className="cs-transition inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#DCF263]/40 bg-[#DCF263]/10 px-6 py-3.5 text-sm font-semibold text-[#DCF263] hover:bg-[#DCF263]/20 sm:w-auto"
                >
                  <Mic className="h-4 w-4" />
                  Talk to Cosmoshift AI
                </button>
              </div>

              <p className="mt-4 text-xs text-[#94A3B8]">
                Free 30-min audit. No pitch. Or{" "}
                <a href="#request" className="font-semibold text-white underline">
                  request a WhatsApp callback below
                </a>
                .
              </p>
            </motion.div>
          </div>
        </section>

        {/* 2. Trust & Impact Metrics Strip (Light White) */}
        <section className="border-b border-[#E2E8F0] bg-white py-14 text-[#0D1117]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-b border-[#E2E8F0] pb-8">
              {STACK_LOGOS.map((item) => (
                <span
                  key={item}
                  className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#525E71]"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
              {IMPACT_STATS.map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-display text-3xl font-extrabold tracking-tight text-[#0D1117] sm:text-4xl">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#525E71] sm:text-sm">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-[11px] text-[#525E71]/80">
              * Based on typical client workflows; results and deployment timelines vary by business
              type and integration scope.
            </p>
          </div>
        </section>

        {/* 3. Problem Agitation — Manual Cost (Dark #0D1117) */}
        <section className="bg-[#0D1117] py-20 text-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#E24B4A]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E24B4A]">
                THE REAL COST OF DOING IT MANUALLY
              </p>
            </div>
            <h2 className="font-display mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              This Is What Running on Manual Actually Costs.
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {MANUAL_COSTS.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-white/10 border-l-[3px] border-l-[#E24B4A] bg-[#050811]/90 p-6"
                >
                  <h3 className="font-display text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{card.desc}</p>
                </div>
              ))}
            </div>

            <p className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-4 text-sm text-[#94A3B8]">
              Every unanswered message, every cold lead, and every missed review compounds.{" "}
              <strong className="text-[#DCF263]">Cosmoshift &times; Engine Room</strong> closes
              those gaps automatically.
            </p>
          </div>
        </section>

        {/* 4. The Process (Off-White #F7F8FA) */}
        <section id="how-it-works" className="bg-[#F7F8FA] py-20 text-[#0D1117]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#16C784]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
                THE PROCESS
              </p>
            </div>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0D1117] sm:text-4xl">
              From Audit to Automation in Under a Week.
            </h2>
            <p className="mt-3 max-w-2xl text-base text-[#525E71]">
              You don&apos;t need to understand AI to benefit from it. We translate your workflow
              into systems that work while you sleep.
            </p>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {PROCESS_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-extrabold ${
                        step.pulse
                          ? "bg-[#16C784] text-[#0D1117] ring-4 ring-[#16C784]/25"
                          : "bg-[#0D1117] text-[#DCF263]"
                      }`}
                    >
                      {step.num}
                    </span>
                    <span className="rounded-full bg-[#16C784]/12 px-3 py-1 text-[11px] font-bold text-[#0D1117]">
                      {step.duration}
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-lg font-bold text-[#0D1117]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#525E71]">{step.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <Link
                href="/book"
                className="cs-transition inline-flex items-center gap-2 rounded-full bg-[#0D1117] px-6 py-3.5 text-sm font-bold text-[#DCF263] hover:bg-[#1b2330]"
              >
                Start With Step 1
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 5. Interactive Industry Switcher (White) */}
        <IndustryTabs />

        {/* 6. Combined Services: Cosmoshift × Engine Room + Digital Products (#services) */}
        <section id="services" className="border-t border-[#E2E8F0] bg-[#F7F8FA] py-20 text-[#0D1117]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#16C784]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
                WHAT WE BUILD TOGETHER
              </p>
            </div>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0D1117] sm:text-4xl">
              Step Inside The Engine Room.
            </h2>

            {/* Subsection A: Partner AI Systems */}
            <p className="mt-10 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#525E71]">
              01 / AI SYSTEMS (FRONT-OFFICE &amp; GROWTH)
            </p>
            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
              {AI_SYSTEMS.map((sys) => (
                <div
                  key={sys.title}
                  className="cs-transition flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-7 hover:border-[#0D1117]/30"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#0D1117] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#DCF263]">
                      {sys.tag}
                    </span>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#0D1117]">
                      {sys.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#525E71]">{sys.desc}</p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                    <span className="text-xs font-medium text-[#525E71]">{sys.target}</span>
                    {sys.hasVoiceDemo ? (
                      <button
                        type="button"
                        onClick={() => setVoiceOrbOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16C784] hover:underline"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        Talk to Cosmoshift AI &rarr;
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Subsection B: Enterprise Workflow & Back-Office Agents */}
            <p className="mt-12 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#525E71]">
              02 / ENTERPRISE WORKFLOW &amp; BACK-OFFICE AGENTS
            </p>
            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
              {ENTERPRISE_AGENTS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
                >
                  <span className="inline-block rounded-full bg-[#F3FBDC] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0D1117]">
                    {item.tag}
                  </span>
                  <h3 className="font-display mt-3 text-lg font-bold text-[#0D1117]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#525E71]">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Subsection C: Digital Products */}
            <p className="mt-12 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#525E71]">
              03 / DIGITAL PRODUCTS
            </p>
            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
              {DIGITAL_PRODUCTS.map((prod) => {
                const Icon = prod.icon;
                return (
                  <div
                    key={prod.title}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-7"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D1117] text-[#DCF263]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#0D1117]">
                      {prod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#525E71]">{prod.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Enterprise Security & Control Strip */}
            <div className="mt-10 rounded-3xl bg-[#0D1117] p-6 text-white sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-[#16C784]" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
                      ENTERPRISE CONTROL
                    </p>
                    <h3 className="font-display text-xl font-bold text-white">
                      Your Data Never Leaves Your Control.
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-[#94A3B8]">
                  <Lock className="h-3.5 w-3.5 text-[#DCF263]" />
                  Bounded Permissions &amp; Approval Gates
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {SECURITY_PILLARS.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <p className="font-display text-sm font-bold text-white">{pillar.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{pillar.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Interactive AED/USD Revenue Calculator (Dark #0D1117) */}
        <RevenueCalculator />

        {/* 8. Comparison Table (Light White) */}
        <section className="bg-white py-20 text-[#0D1117]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#16C784]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
                TWO WAYS TO RUN A BUSINESS
              </p>
            </div>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0D1117] sm:text-4xl">
              One Is Costing You Clients.
            </h2>

            <div className="mt-8 overflow-hidden rounded-3xl border border-[#E2E8F0]">
              <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="border-b border-[#E2E8F0] bg-[#F7F8FA] px-6 py-4 text-xs font-extrabold uppercase tracking-[0.12em] text-[#525E71] md:border-r">
                  Without Cosmoshift
                </div>
                <div className="border-b border-[#E2E8F0] bg-[#0D1117] px-6 py-4 text-xs font-extrabold uppercase tracking-[0.12em] text-[#DCF263]">
                  With Cosmoshift &times; Engine Room
                </div>
              </div>

              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.without}
                  className="grid grid-cols-1 border-b border-[#E2E8F0] last:border-b-0 md:grid-cols-2"
                >
                  <div className="flex items-start gap-3 bg-white px-6 py-4 text-sm text-[#525E71] md:border-r md:border-[#E2E8F0]">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-[#E24B4A]" />
                    <span>{row.without}</span>
                  </div>
                  <div className="flex items-start gap-3 bg-[#16C784]/[0.06] px-6 py-4 text-sm font-medium text-[#0D1117]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16C784]" />
                    <span>{row.with}</span>
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-1 bg-[#F7F8FA] md:grid-cols-2">
                <div className="px-6 py-4 text-sm font-semibold text-[#525E71] md:border-r md:border-[#E2E8F0]">
                  Your day is full of tasks that don&apos;t grow the business.
                </div>
                <div className="bg-[#DCF263]/35 px-6 py-4 text-sm font-bold text-[#0D1117]">
                  Your systems run the busywork. You run the business.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Our Works (Arogya Theeram, Telos Theme Apps) & Client Reviews */}
        <WorksAndReviewsSection />

        {/* 10. Quick Strategy Call Form + FAQ (#request & #faq) */}
        <section id="faq" className="border-t border-[#E2E8F0] bg-[#F7F8FA] py-20 text-[#0D1117]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            {/* Inline Lead Form Card (#request) */}
            <div
              id="request"
              className="rounded-3xl border border-white/10 bg-[#0D1117] p-6 text-white shadow-2xl sm:p-8 lg:col-span-5"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#DCF263]">
                FREE STRATEGY CALL
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold text-white">
                Request a Callback or Audit
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Drop your details and our Dubai team will message you on WhatsApp or email.
              </p>

              <div className="mt-5">
                <LeadForm onOpenPrivacy={() => setPrivacyOpen(true)} />
              </div>

              <p className="mt-4 text-center text-xs text-[#94A3B8]">
                Prefer self-serve booking?{" "}
                <Link href="/book" className="font-semibold text-[#16C784] hover:underline">
                  Pick a 30-min slot &rarr;
                </Link>
              </p>
            </div>

            {/* 7-Item FAQ Accordion */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-[#16C784]" />
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#16C784]">
                  FREQUENTLY ASKED QUESTIONS
                </p>
              </div>
              <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#0D1117]">
                Questions We Get Asked Every Time.
              </h2>

              <div className="mt-7 space-y-3">
                {FAQS.map((faq, idx) => (
                  <details
                    key={faq.q}
                    open={idx === 0}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-bold text-[#0D1117]">
                      <span>{faq.q}</span>
                      <ChevronDown className="cs-faq-chevron cs-transition h-4 w-4 shrink-0 text-[#525E71]" />
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-[#525E71]">{faq.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 10. Final Grid CTA (#book) */}
        <section
          id="book"
          className="relative overflow-hidden bg-[#0D1117] py-20 text-white"
        >
          <div
            className="cs-grid-bg pointer-events-none absolute inset-0 opacity-70"
            aria-hidden="true"
          />
          <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#DCF263]">
              NEXT STEP
            </p>
            <h2 className="font-display mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              One Conversation Could Change How Your Business Operates.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-[#94A3B8]">
              Book your free 30-minute AI Audit with Cosmoshift Dubai and walk away with a clear
              automation blueprint.
            </p>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <Link
                href="/book"
                className="cs-transition inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16C784] px-7 py-4 text-sm font-bold text-[#0D1117] shadow-[0_0_30px_rgba(22,199,132,0.35)] hover:bg-[#20E89C] sm:w-auto"
              >
                Book My 30-Minute Free Audit
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setVoiceOrbOpen(true)}
                className="cs-transition inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#DCF263]/40 bg-[#DCF263]/10 px-7 py-4 text-sm font-semibold text-[#DCF263] hover:bg-[#DCF263]/20 sm:w-auto"
              >
                <Mic className="h-4 w-4" />
                Try Voice Agent Demo
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {["No commitment", "No tech knowledge needed", "Systems live in weeks"].map(
                (trust) => (
                  <div
                    key={trust}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs font-medium text-white/85"
                  >
                    {trust}
                  </div>
                )
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050811] py-12 pb-24 text-xs text-[#94A3B8] md:pb-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-1.5">
            <CosmoshiftLogo />
            <p className="pt-1">
              Dubai, United Arab Emirates &middot; Joint Delivery with Engine Room Partner
            </p>
            <p>&copy; 2026 Cosmoshift. All rights reserved.</p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="tel:+971567474001"
              onClick={() => trackMetaPixelEvent("Contact", { content_name: "phone_footer" })}
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <Phone className="h-3.5 w-3.5 text-[#16C784]" />
              +971 56 747 4001
            </a>
            <a
              href="mailto:cosmoshift8@gmail.com"
              onClick={() => trackMetaPixelEvent("Contact", { content_name: "email_footer" })}
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <Mail className="h-3.5 w-3.5 text-[#DCF263]" />
              cosmoshift8@gmail.com
            </a>
            <Link href="/book" className="hover:text-white">
              Book Call
            </Link>
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="hover:text-white"
            >
              Privacy Policy
            </button>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/data-deletion" className="hover:text-white">
              Data Deletion
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-white/10 bg-[#050811]/95 px-4 py-3 backdrop-blur-md md:hidden">
        <Link
          href="/book"
          className="flex-1 rounded-full bg-[#16C784] py-3 text-center text-sm font-bold text-[#0D1117]"
        >
          Book Free AI Audit
        </Link>
        <a
          href="#request"
          aria-label="Request Callback"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-[#DCF263]"
        >
          <Calendar className="h-5 w-5" />
        </a>
      </div>

      <VoiceOrbModal open={voiceOrbOpen} onClose={() => setVoiceOrbOpen(false)} />
      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      <CookieBanner />
      <FloatingDock />
    </div>
  );
}
