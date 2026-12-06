import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, readLocalDb, writeLocalDb } from "@/lib/supabase";
import { enforceRateLimit } from "@/lib/rate-limit";

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.ADMIN_PASSWORD || "cosmoshift2026";
  const provided = request.headers.get("x-admin-password") ?? "";
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "admin",
    limit: 20,
    windowSeconds: 900,
  });
  if (limited) return limited;

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const [leadsRes, bookingsRes] = await Promise.all([
      supabase.from("leads").select("*").order("created_at", { ascending: false }).limit(200),
      supabase
        .from("bookings")
        .select("*")
        .order("booking_date", { ascending: true })
        .order("time_slot", { ascending: true })
        .limit(200),
    ]);

    if (leadsRes.error || bookingsRes.error) {
      return NextResponse.json(
        { error: leadsRes.error?.message || bookingsRes.error?.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      leads: leadsRes.data ?? [],
      bookings: bookingsRes.data ?? [],
      storage: "supabase",
    });
  }

  const db = readLocalDb();
  return NextResponse.json({
    leads: db.leads,
    bookings: db.bookings,
    storage: "local",
  });
}

export async function PATCH(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "admin",
    limit: 20,
    windowSeconds: 900,
  });
  if (limited) return limited;

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const table = body.table === "bookings" ? "bookings" : "leads";
    const id = String(body.id ?? "").trim();
    const status = String(body.status ?? "").trim();

    if (!id || !status) {
      return NextResponse.json({ error: "Missing id or status" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error } = await supabase.from(table).update({ status }).eq("id", id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    const db = readLocalDb();
    if (table === "leads") {
      db.leads = db.leads.map((l) => (l.id === id ? { ...l, status } : l));
    } else {
      db.bookings = db.bookings.map((b) => (b.id === id ? { ...b, status } : b));
    }
    writeLocalDb(db);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
