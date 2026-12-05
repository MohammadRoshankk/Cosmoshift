"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, Menu } from "lucide-react";

const NAV_LINKS = [
  { id: "services", label: "Services", href: "#services" },
  { id: "industries", label: "Industries", href: "#industries" },
  { id: "works", label: "Works", href: "#works" },
  { id: "calculator", label: "Calculator", href: "#calculator" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

export function FloatingPillNav() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);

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
        className={`cs-transition flex h-[52px] w-full max-w-[660px] items-center justify-between rounded-full border px-4 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-[28px] ${
          scrolled
            ? "border-white/15 bg-[#0D1117]/80"
            : "border-white/15 bg-[#0D1117]/45"
        }`}
      >
        {/* Brand */}
        <a
          href="#hero"
          className="inline-flex items-center gap-2 font-display text-sm font-bold tracking-tight text-white"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#DCF263] text-xs font-extrabold text-[#0D1117]">
            C
          </span>
          <span>
            Cosmoshift<span className="text-[#16C784]">.</span>
          </span>
        </a>

        {/* Desktop Links */}
        <div className="hidden items-center gap-1 border-l border-white/15 pl-3 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                className={`cs-transition rounded-full px-3 py-1.5 text-[13px] font-medium ${
                  isActive
                    ? "bg-white/15 text-[#DCF263]"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </div>

        {/* Desktop CTA + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <Link
            href="/book"
            className="cs-transition hidden items-center gap-1.5 rounded-full bg-[#16C784] px-4 py-1.5 text-[13px] font-bold text-[#0D1117] hover:bg-[#20E89C] md:inline-flex"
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
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-[#DCF263]"
              >
                {link.label}
              </a>
            ))}
          </div>
          <Link
            href="/book"
            onClick={() => setMobileOpen(false)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#16C784] py-3 text-sm font-bold text-[#0D1117]"
          >
            Book Free Audit
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </header>
  );
}
