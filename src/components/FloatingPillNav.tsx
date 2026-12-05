"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, Menu } from "lucide-react";
import { LiquidGlassTabs } from "./LiquidGlassTabs";

const NAV_LINKS = [
  { id: "industries", label: "Industries", href: "#industries" },
  { id: "services", label: "Services", href: "#services" },
  { id: "calculator", label: "Calculator", href: "#calculator" },
  { id: "works", label: "Works", href: "#works" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

export function FloatingPillNav() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("industries");
  const [mobileOpen, setMobileOpen] = useState(false);
  const manualClickUntilRef = useRef<number>(0);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > window.innerHeight * 0.55);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < manualClickUntilRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -50% 0px" }
    );

    for (const item of NAV_LINKS) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <header className="fixed inset-x-0 top-4 z-40 flex flex-col items-center px-4">
      <nav
        aria-label="Primary navigation"
        className={`cs-transition flex h-[52px] w-full max-w-[780px] items-center justify-between rounded-full border px-4 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-[28px] ${
          scrolled
            ? "border-white/15 bg-[#0D1117]/85"
            : "border-white/15 bg-[#0D1117]/50"
        }`}
      >
        {/* Brand */}
        <a
          href="#hero"
          className="inline-flex shrink-0 items-center gap-2 font-display text-sm font-bold tracking-tight text-white"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#DCF263] text-xs font-extrabold text-[#0D1117]">
            C
          </span>
          <span>
            Cosmoshift<span className="text-[#16C784]">.</span>
          </span>
        </a>

        {/* Desktop Links with Apple Liquid Glass Sliding Zoom Selector */}
        <LiquidGlassTabs
          items={NAV_LINKS}
          activeId={activeId}
          onSelect={(id) => {
            manualClickUntilRef.current = Date.now() + 750;
            setActiveId(id);
          }}
          layoutId="floating-pill-nav"
          variant="dark"
          containerClassName="hidden items-center gap-2 border-l border-white/15 pl-3.5 md:flex"
          itemClassName="px-3.5 py-1.5 text-[13px] font-medium"
        />

        {/* Desktop CTA + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <Link
            href="/book"
            className="cs-transition hidden shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[#16C784] px-4 py-1.5 text-[13px] font-bold text-[#0D1117] hover:bg-[#20E89C] md:inline-flex"
          >
            Book Free Audit
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white md:hidden"
          >
            {mobileOpen ? <ChevronLeft className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen ? (
        <div className="mt-2 w-full max-w-[480px] rounded-2xl border border-white/15 bg-[#0D1117]/90 p-4 shadow-2xl backdrop-blur-[32px] md:hidden">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => {
              const isFocused = activeId === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={() => {
                    setActiveId(link.id);
                    setMobileOpen(false);
                  }}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isFocused
                      ? "border border-white/25 bg-white/15 text-[#DCF263] backdrop-blur-md"
                      : "text-white/85 hover:bg-white/10 hover:text-[#DCF263]"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
          <Link
            href="/book"
            onClick={() => setMobileOpen(false)}
            className="cs-transition mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#16C784] py-3 text-sm font-bold text-[#0D1117]"
          >
            Book Free Audit
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </header>
  );
}
