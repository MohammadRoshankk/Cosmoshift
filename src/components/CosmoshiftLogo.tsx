import React from "react";

interface CosmoshiftLogoProps {
  className?: string;
}

export function CosmoshiftLogo({ className = "" }: CosmoshiftLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#DCF263" />
        <path
          d="M21.5 11.2C20.1 9.8 18.2 9 16 9C11.6 9 8 12.6 8 17C8 21.4 11.6 25 16 25C18.3 25 20.3 24.1 21.7 22.6"
          stroke="#1C3F60"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="22.5" cy="17" r="2.5" fill="#1C3F60" />
      </svg>
      <span className="font-display text-[20px] font-semibold tracking-tight text-white">
        cosmoshift<span className="text-[#DCF263]">.</span>
      </span>
    </span>
  );
}
