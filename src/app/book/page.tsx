"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Video,
} from "lucide-react";
import { CosmoshiftLogo } from "@/components/CosmoshiftLogo";
import {
  captureAttribution,
  generateEventId,
  trackMetaPixelEvent,
  type AttributionData,
} from "@/lib/attribution";

interface SlotOption {
  time: string;
  available: boolean;
}

function getUpcomingWeekdays(count = 10): { iso: string; label: string; day: string }[] {
  const days: { iso: string; label: string; day: string }[] = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);

  while (days.length < count) {
    const dayOfWeek = cursor.getDay();
    // UAE business week: Mon–Fri (and Sun optional; let's offer Mon–Fri)
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      const iso = cursor.toISOString().split("T")[0];
      const label = cursor.toLocaleDateString("en-AE", {
        month: "short",
        day: "numeric",
      });
      const day = cursor.toLocaleDateString("en-AE", { weekday: "short" });
      days.push({ iso, label, day });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export default function BookPage() {
  const [dates, setDates] = useState<{ iso: string; label: string; day: string }[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+971 ");
  const [company, setCompany] = useState("");
  const [notes, setNotes] = useState("");
  const [prefilled, setPrefilled] = useState(false);
  const [attribution, setAttribution] = useState<AttributionData | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const upcoming = getUpcomingWeekdays(10);
    setDates(upcoming);
    if (upcoming[0]) {
      setSelectedDate(upcoming[0].iso);
    }
    setAttribution(captureAttribution());

    // Pre-fill fields when coming from Voice Agent Summary
    const params = new URLSearchParams(window.location.search);
    const pName = params.get("name");
    const pEmail = params.get("email");
    const pPhone = params.get("phone");
    const pCompany = params.get("company");
    const pNotes = params.get("notes");
    if (pName) setFullName(pName);
    if (pEmail) setEmail(pEmail);
    if (pPhone) setPhone(pPhone);
    if (pCompany) setCompany(pCompany);
    if (pNotes) setNotes(pNotes);
    if (pName || pEmail || pPhone || pCompany) {
      setPrefilled(true);
    }
  }, []);

  useEffect(() => {
    if (!selectedDate) return;
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot(null);

    fetch(`/api/bookings?date=${encodeURIComponent(selectedDate)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSlots(Array.isArray(data.slots) ? data.slots : []);
      })
      .catch(() => {
        if (!active) return;
        setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!selectedSlot) {
      setError("Please select an available time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const eventId = generateEventId();
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          company,
          notes,
          booking_date: selectedDate,
          time_slot: selectedSlot,
          event_id: eventId,
          ...(attribution ?? captureAttribution()),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not complete booking.");
      } else {
        trackMetaPixelEvent(
          "Schedule",
          { content_name: "strategy_call_30min", booking_date: selectedDate },
          eventId
        );
        setConfirmed(true);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#2B2F36]">
      <header className="bg-[#1C3F60] border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" aria-label="Cosmoshift Home">
            <CosmoshiftLogo />
          </Link>
          <Link
            href="/"
            className="cs-transition inline-flex items-center gap-1.5 text-xs font-medium text-[#B9C7D6] hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to overview
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
        {confirmed ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-[#DDE4EB] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCF263] text-[#1C3F60]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7A8C]">
              CONFIRMED &middot; COSMOSHIFT DUBAI
            </p>
            <h1 className="font-display mt-2 text-2xl font-semibold text-[#1C3F60] sm:text-3xl">
              Your AI Strategy Call Is Booked
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#6B7A8C]">
              We&apos;ve reserved{" "}
              <strong className="text-[#1C3F60]">
                {selectedDate} at {selectedSlot} (GST / Asia/Dubai)
              </strong>{" "}
              for <strong className="text-[#1C3F60]">{company}</strong>. Calendar details will be
              sent from <span className="font-medium text-[#1C3F60]">cosmoshift8@gmail.com</span>.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="cs-transition rounded-full bg-[#1C3F60] px-6 py-3 text-sm font-semibold text-white hover:bg-[#15314B]"
              >
                Return to Cosmoshift
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Info Panel */}
            <div className="rounded-2xl bg-[#1C3F60] p-6 text-white sm:p-8 lg:col-span-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#DCF263]">
                FREE &middot; 30 MINUTES
              </p>
              <h1 className="font-display mt-2 text-2xl font-medium leading-tight text-white">
                Cosmoshift AI Strategy Call
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#B9C7D6]">
                A focused working session with the Cosmoshift Dubai team to map your CRM,
                WhatsApp Business, and workflow automation opportunities.
              </p>

              <div className="mt-6 space-y-3 border-t border-white/15 pt-5 text-sm text-[#B9C7D6]">
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-[#DCF263]" />
                  30 min discovery &amp; process map
                </p>
                <p className="flex items-center gap-2.5">
                  <Video className="h-4 w-4 text-[#DCF263]" />
                  Google Meet / Video Call
                </p>
                <p className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-[#DCF263]" />
                  Asia/Dubai (GST, UTC+4)
                </p>
              </div>

              <div className="mt-8 rounded-xl bg-[#15314B] p-4 text-xs text-[#B9C7D6]">
                Need an urgent slot? Reach Cosmoshift directly on WhatsApp at{" "}
                <strong className="text-white">+971 56 747 4001</strong> or{" "}
                <strong className="text-white">cosmoshift8@gmail.com</strong>.
              </div>
            </div>

            {/* Right Date, Time & Details Panel */}
            <form
              onSubmit={handleConfirm}
              className="rounded-2xl border border-[#DDE4EB] bg-white p-6 sm:p-8 lg:col-span-8"
            >
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#1C3F60]">
                <Calendar className="h-5 w-5 text-[#1C3F60]" />
                1. Choose a Date &amp; Time (Dubai Time)
              </h2>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {dates.map((d) => {
                  const active = d.iso === selectedDate;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDate(d.iso)}
                      className={`cs-transition rounded-xl border px-3 py-2.5 text-left ${
                        active
                          ? "border-[#1C3F60] bg-[#1C3F60] text-white"
                          : "border-[#DDE4EB] bg-white text-[#2B2F36] hover:border-[#1C3F60]/40"
                      }`}
                    >
                      <span
                        className={`block text-[11px] uppercase ${
                          active ? "text-[#DCF263]" : "text-[#6B7A8C]"
                        }`}
                      >
                        {d.day}
                      </span>
                      <span className="text-sm font-semibold">{d.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7A8C]">
                  Available Slots
                </p>
                {loadingSlots ? (
                  <div className="mt-3 flex items-center gap-2 text-sm text-[#6B7A8C]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking availability...
                  </div>
                ) : (
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {slots.map((slot) => {
                      const isSelected = selectedSlot === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedSlot(slot.time)}
                          className={`cs-transition rounded-lg border py-2.5 text-sm font-semibold ${
                            !slot.available
                              ? "cursor-not-allowed border-[#DDE4EB] bg-[#F6F8FA] text-[#6B7A8C]/40 line-through"
                              : isSelected
                              ? "border-[#1C3F60] bg-[#DCF263] text-[#1C3F60]"
                              : "border-[#DDE4EB] bg-white text-[#1C3F60] hover:border-[#1C3F60]"
                          }`}
                        >
                          {slot.time} GST
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#1C3F60]">
                  2. Your Details
                </h2>
                {prefilled ? (
                  <span className="rounded-full bg-[#F3FBDC] px-3 py-1 text-[11px] font-semibold text-[#1C3F60]">
                    Pre-filled from your Cosmoshift AI call
                  </span>
                ) : null}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="book-full-name" className="mb-1 block text-xs font-semibold text-[#1C3F60]">
                    Full Name *
                  </label>
                  <input
                    id="book-full-name"
                    name="full_name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-[#DDE4EB] px-3.5 py-2.5 text-sm focus:border-[#1C3F60] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="book-email" className="mb-1 block text-xs font-semibold text-[#1C3F60]">
                    Work Email *
                  </label>
                  <input
                    id="book-email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-lg border border-[#DDE4EB] px-3.5 py-2.5 text-sm focus:border-[#1C3F60] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="book-phone" className="mb-1 block text-xs font-semibold text-[#1C3F60]">
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="book-phone"
                    name="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+971 56 747 4001"
                    className="w-full rounded-lg border border-[#DDE4EB] px-3.5 py-2.5 text-sm focus:border-[#1C3F60] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="book-company" className="mb-1 block text-xs font-semibold text-[#1C3F60]">
                    Company or Brand *
                  </label>
                  <input
                    id="book-company"
                    name="company"
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Your company name"
                    className="w-full rounded-lg border border-[#DDE4EB] px-3.5 py-2.5 text-sm focus:border-[#1C3F60] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="book-notes" className="mb-1 block text-xs font-semibold text-[#1C3F60]">
                  What would you like to automate?
                </label>
                <textarea
                  id="book-notes"
                  name="notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="CRM, WhatsApp Business, lead routing, reporting..."
                  className="w-full resize-none rounded-lg border border-[#DDE4EB] px-3.5 py-2 text-sm focus:border-[#1C3F60] focus:outline-none"
                />
              </div>

              {error ? (
                <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="cs-transition mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#DCF263] px-6 py-3.5 text-sm font-semibold text-[#1C3F60] hover:bg-[#CFE650] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirming Slot...
                  </>
                ) : (
                  "Confirm Strategy Call"
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
