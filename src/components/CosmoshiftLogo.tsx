import React from "react";

interface CsMonogramSvgProps {
  className?: string;
}

export function CsMonogramSvg({ className = "h-5 w-auto" }: CsMonogramSvgProps) {
  return (
    <svg
      viewBox="0 0 275 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M158 0H64C28.6538 0 0 28.6538 0 64C0 99.3462 28.6538 128 64 128H128L157 97H64C45.7746 97 31 82.2254 31 64C31 45.7746 45.7746 31 64 31H127L158 0Z"
        fill="currentColor"
      />
      <path
        d="M153 29H229C253.853 29 274 44.5 274 58H124L153 29Z"
        fill="currentColor"
      />
      <path
        d="M123 69H239C260 69 275 88 275 112.5C275 136.5 255 156 228 156H119L149 126H228C236.5 126 243 119.5 243 111.5C243 103.5 236.5 97 228 97H151L123 69Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface CosmoshiftLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
}

export function CosmoshiftLogo({
  className = "",
  size = "md",
  showWordmark = true,
}: CosmoshiftLogoProps) {
  const iconSize =
    size === "sm" ? "h-4 w-auto" : size === "lg" ? "h-7 w-auto" : "h-5 w-auto";
  const textSize =
    size === "sm"
      ? "text-[11px] tracking-[0.22em]"
      : size === "lg"
      ? "text-[15px] tracking-[0.26em]"
      : "text-[13px] tracking-[0.24em]";

  return (
    <span className={`inline-flex items-center gap-2.5 text-white ${className}`}>
      <CsMonogramSvg className={iconSize} />
      {showWordmark ? (
        <span className={`font-display font-semibold uppercase leading-none ${textSize}`}>
          COSMOSHIFT
        </span>
      ) : null}
    </span>
  );
}
