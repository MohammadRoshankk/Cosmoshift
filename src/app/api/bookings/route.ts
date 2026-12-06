import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  getSupabaseAdmin,
  notifyWebhook,
  readLocalDb,
  writeLocalDb,
  type BookingRecord,
} from "@/lib/supabase";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { enforceRateLimit } from "@/lib/rate-limit";

const DUBAI_SLOTS = [
  "09:30",
  "10:30",
  "11:30",
  "12:30",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];

export async function GET(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "bookings-read",
    limit: 60,
    windowSeconds: 300,
  });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Valid YYYY-MM-DD date required." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  let bookedSlots: string[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("bookings")
      .select("time_slot")
      .eq("booking_date", date)
      .neq("status", "cancelled");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    bookedSlots = (data ?? []).map((row: { time_slot: string }) => row.time_slot);
  } else {
    const db = readLocalDb();
    bookedSlots = db.bookings
      .filter((b) => b.booking_date === date && b.status !== "cancelled")
      .map((b) => b.time_slot);
  }

  return NextResponse.json({
    date,
    timezone: "Asia/Dubai",
    slots: DUBAI_SLOTS.map((slot) => ({
      time: slot,
      available: !bookedSlots.includes(slot),
    })),
  });
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "bookings-write",
    limit: 10,
    windowSeconds: 900,
  });
  if (limited) return limited;

  try {
    const body = await request.json();

    if (body.website_hp && String(body.website_hp).trim() !== "") {
      return NextResponse.json({ ok: true, id: "filtered" });
    }

    const full_name = String(body.full_name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const company = String(body.company ?? "").trim();
    const notes = String(body.notes ?? "").trim();
    const booking_date = String(body.booking_date ?? "").trim();
    const time_slot = String(body.time_slot ?? "").trim();

    if (!full_name || !email || !phone || !company || !booking_date || !time_slot) {
      return NextResponse.json(
        { error: "Please complete all required booking details." },
        { status: 400 }
      );
    }

    if (!DUBAI_SLOTS.includes(time_slot)) {
      return NextResponse.json({ error: "Invalid time slot selected." }, { status: 400 });
    }

    const record: BookingRecord = {
      id: crypto.randomUUID(),
      full_name,
      email,
      phone,
      company,
      notes: notes || undefined,
      booking_date,
      time_slot,
      timezone: "Asia/Dubai",
      gclid: body.gclid ? String(body.gclid) : undefined,
      fbclid: body.fbclid ? String(body.fbclid) : undefined,
      fbp: body.fbp ? String(body.fbp) : undefined,
      fbc: body.fbc ? String(body.fbc) : undefined,
      event_id: body.event_id ? String(body.event_id) : crypto.randomUUID(),
      utm_source: body.utm_source ? String(body.utm_source) : undefined,
      utm_medium: body.utm_medium ? String(body.utm_medium) : undefined,
      utm_campaign: body.utm_campaign ? String(body.utm_campaign) : undefined,
      status: "confirmed",
      created_at: new Date().toISOString(),
    };

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error } = await supabase.from("bookings").insert({
        id: record.id,
        full_name: record.full_name,
        email: record.email,
        phone: record.phone,
        company: record.company,
        notes: record.notes ?? null,
        booking_date: record.booking_date,
        time_slot: record.time_slot,
        timezone: record.timezone,
        gclid: record.gclid ?? null,
        fbclid: record.fbclid ?? null,
        fbp: record.fbp ?? null,
        fbc: record.fbc ?? null,
        event_id: record.event_id ?? null,
        utm_source: record.utm_source ?? null,
        utm_medium: record.utm_medium ?? null,
        utm_campaign: record.utm_campaign ?? null,
        status: record.status,
      });

      if (error) {
        if (error.code === "23505") {
          return NextResponse.json(
            { error: "That time slot was just booked. Please choose another slot." },
            { status: 409 }
          );
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else {
      const db = readLocalDb();
      const conflict = db.bookings.some(
        (b) =>
          b.booking_date === record.booking_date &&
          b.time_slot === record.time_slot &&
          b.status !== "cancelled"
      );
      if (conflict) {
        return NextResponse.json(
          { error: "That time slot was just booked. Please choose another slot." },
          { status: 409 }
        );
      }
      db.bookings.unshift(record);
      writeLocalDb(db);
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;
    const userAgent = request.headers.get("user-agent") || undefined;

    await Promise.allSettled([
      notifyWebhook("booking.confirmed", record),
      sendMetaCapiEvent({
        eventName: "Schedule",
        eventId: record.event_id || record.id,
        eventSourceUrl: body.landing_page ? String(body.landing_page) : undefined,
        email: record.email,
        phone: record.phone,
        fullName: record.full_name,
        fbp: record.fbp,
        fbc: record.fbc,
        clientIp,
        userAgent,
        customData: {
          booking_date: record.booking_date,
          time_slot: record.time_slot,
          company: record.company,
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      booking: record,
      storage: supabase ? "supabase" : "local",
    });
  } catch {
    return NextResponse.json({ error: "Invalid booking payload." }, { status: 400 });
  }
}
