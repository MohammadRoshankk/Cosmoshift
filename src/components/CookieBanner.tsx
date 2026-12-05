"use client";

import React, { useEffect, useState } from "react";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("cs_cookie_consent");
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function handleConsent(choice: "accepted" | "essential") {
    try {
      window.localStorage.setItem("cs_cookie_consent", choice);
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-30 mx-auto max-w-xs rounded-2xl border border-white/15 bg-[#0B101E]/95 p-3.5 text-white shadow-2xl backdrop-blur-md md:bottom-4 md:left-4 md:right-auto">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#DCF263]">
        Cookie Preferences
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
        We use essential cookies for booking reliability and optional analytics cookies.
      </p>
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleConsent("accepted")}
          className="cs-transition rounded-full bg-[#DCF263] px-3.5 py-1.5 text-[11px] font-bold text-[#0D1117] hover:bg-[#CFE650]"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={() => handleConsent("essential")}
          className="cs-transition rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/10"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
