"use client";

import React from "react";
import { Star } from "lucide-react";

interface ReviewItem {
  quote: string;
  author: string;
  company: string;
}

const REVIEWS: ReviewItem[] = [
  {
    quote:
      "Rebuilt our Arogya Theeram website, clinical software, and automated patient reminders—saving our front desk hours daily.",
    author: "Dr. Arjun Nair",
    company: "Arogya Theeram",
  },
  {
    quote:
      "Clean, trustworthy client intake and advocate discovery from day one. Everything works effortlessly.",
    author: "Adv. Tariq Al Mazrouei",
    company: "Advocato Legal",
  },
  {
    quote:
      "Telos feels refreshingly calm. Native widgets, voice to-dos, and journaling without the bloat.",
    author: "Faisal Al Mansoori",
    company: "Telos · Play Store",
  },
  {
    quote:
      "Muslim Go+ and Entheos are fast, reliable offline, and thoughtfully designed without clutter.",
    author: "Amina Siddiqui",
    company: "Muslim Go+ & Entheos",
  },
  {
    quote:
      "Evening WhatsApp and website enquiries used to wait until morning. Now leads are qualified and booked automatically.",
    author: "Nadia Khoury",
    company: "Crescent Properties Dubai",
  },
];

export function WorksAndReviewsSection() {
  const marqueeReviews = [...REVIEWS, ...REVIEWS];

  return (
    <section
      id="works"
      className="border-t border-white/10 bg-[#0D1117] py-16 text-white"
    >
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#DCF263]">
          CLIENT REVIEWS
        </p>
        <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Trusted by Clinics, Legal Teams &amp; App Founders
        </h2>
      </div>

      {/* Horizontal Moving Reviews Strip */}
      <div className="cs-marquee-row relative mt-10 overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#0D1117] to-transparent sm:w-28" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#0D1117] to-transparent sm:w-28" />

        <div className="cs-marquee-left flex w-max gap-4 px-4">
          {marqueeReviews.map((review, idx) => (
            <div
              key={`${review.author}-${idx}`}
              className="flex w-[310px] shrink-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#050811] p-5 sm:w-[350px]"
            >
              <div>
                <div className="flex items-center gap-0.5 text-[#DCF263]">
                  {Array.from({ length: 5 }).map((_, sIdx) => (
                    <Star
                      key={sIdx}
                      className="h-3.5 w-3.5 fill-[#DCF263] text-[#DCF263]"
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-200">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>
              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="font-display text-xs font-bold text-white">
                  {review.author}
                </p>
                <p className="text-[11px] text-[#94A3B8]">{review.company}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
