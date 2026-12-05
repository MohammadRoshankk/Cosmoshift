"use client";

import React, { useEffect, useRef, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";

export interface LiquidGlassTabItem {
  id: string;
  label: React.ReactNode;
  href?: string;
}

interface LiquidGlassTabsProps {
  items: LiquidGlassTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  layoutId: string;
  variant?: "dark" | "light";
  containerClassName?: string;
  itemClassName?: string;
}

export function LiquidGlassTabs({
  items,
  activeId,
  onSelect,
  layoutId,
  variant = "dark",
  containerClassName = "",
  itemClassName = "",
}: LiquidGlassTabsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isGliding, setIsGliding] = useState(false);
  const glideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const focusedId = hoveredId ?? activeId;

  useEffect(() => {
    setIsGliding(true);
    if (glideTimerRef.current) clearTimeout(glideTimerRef.current);
    glideTimerRef.current = setTimeout(() => {
      setIsGliding(false);
    }, 180);
    return () => {
      if (glideTimerRef.current) clearTimeout(glideTimerRef.current);
    };
  }, [focusedId]);

  const lensStyles =
    variant === "light"
      ? "border border-[#0D1117]/20 bg-gradient-to-b from-[#0D1117]/95 via-[#0D1117]/85 to-[#0D1117]/90 shadow-[0_8px_24px_rgba(13,17,23,0.22),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md"
      : "border border-white/40 bg-gradient-to-b from-white/30 via-white/14 to-[#DCF263]/14 shadow-[0_6px_22px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_0_rgba(255,255,255,0.18)] backdrop-blur-md";

  const activeTextStyles =
    variant === "light" ? "font-semibold text-[#DCF263]" : "font-semibold text-[#DCF263]";
  const inactiveTextStyles =
    variant === "light" ? "text-[#525E71]" : "text-white/75";

  return (
    <LayoutGroup id={layoutId}>
      <div
        onMouseLeave={() => setHoveredId(null)}
        className={containerClassName}
      >
        {items.map((item) => {
          const isFocused = focusedId === item.id;
          const inner = (
            <>
              {isFocused ? (
                <motion.span
                  layoutId={`${layoutId}-lens`}
                  aria-hidden="true"
                  animate={{
                    scale: isGliding ? 1.09 : 1.02,
                  }}
                  transition={{
                    layout: {
                      type: "spring",
                      stiffness: 380,
                      damping: 26,
                      mass: 0.85,
                    },
                    scale: {
                      type: "spring",
                      stiffness: 420,
                      damping: 24,
                    },
                  }}
                  className={`pointer-events-none absolute inset-0 z-0 rounded-full ${lensStyles}`}
                />
              ) : null}

              <motion.span
                animate={{
                  scale: isFocused ? (isGliding ? 1.08 : 1.04) : 0.98,
                }}
                transition={{
                  type: "spring",
                  stiffness: 440,
                  damping: 26,
                }}
                className={`relative z-10 inline-flex items-center gap-1.5 transition-colors duration-150 ${
                  isFocused ? activeTextStyles : inactiveTextStyles
                }`}
              >
                {item.label}
              </motion.span>
            </>
          );

          if (item.href) {
            return (
              <a
                key={item.id}
                href={item.href}
                onMouseEnter={() => setHoveredId(item.id)}
                onClick={() => onSelect(item.id)}
                className={`cs-tab-btn relative select-none ${itemClassName}`}
              >
                {inner}
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setHoveredId(item.id)}
              onClick={() => onSelect(item.id)}
              className={`cs-tab-btn relative select-none ${itemClassName}`}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
