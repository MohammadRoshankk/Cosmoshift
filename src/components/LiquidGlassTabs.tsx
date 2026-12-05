"use client";

import React from "react";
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
  const lensStyles =
    variant === "light"
      ? "border border-[#0D1117]/20 bg-gradient-to-b from-[#0D1117]/95 via-[#0D1117]/85 to-[#0D1117]/90 shadow-[0_8px_24px_rgba(13,17,23,0.22),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md"
      : "border border-white/40 bg-gradient-to-b from-white/30 via-white/14 to-[#DCF263]/14 shadow-[0_6px_22px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_0_rgba(255,255,255,0.18)] backdrop-blur-md";

  const activeTextStyles = "font-semibold text-[#DCF263]";
  const inactiveTextStyles =
    variant === "light"
      ? "text-[#525E71] hover:text-[#0D1117]"
      : "text-white/75 hover:text-white";

  return (
    <LayoutGroup id={layoutId}>
      <div className={containerClassName}>
        {items.map((item) => {
          const isActive = activeId === item.id;
          const inner = (
            <>
              {isActive ? (
                <motion.span
                  layoutId={`${layoutId}-lens`}
                  aria-hidden="true"
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 32,
                    mass: 0.8,
                  }}
                  className={`pointer-events-none absolute inset-0 z-0 rounded-full ${lensStyles}`}
                />
              ) : null}

              <motion.span
                animate={{
                  scale: isActive ? 1.04 : 1,
                }}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 28,
                }}
                className={`relative z-10 inline-flex items-center gap-1.5 transition-colors duration-150 ${
                  isActive ? activeTextStyles : inactiveTextStyles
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
