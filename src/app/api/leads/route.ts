import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  getSupabaseAdmin,
  notifyWebhook,
  readLocalDb,
  writeLocalDb,
  type LeadRecord,
} from "@/lib/supabase";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, {
    bucket: "leads",
    limit: 10,
    windowSeconds: 900,
  });
  if (limited) return limited;

  try {
    const body = await request.json();

    // Honeypot check (mirrors StriveSync's hidden spam trap)
    if (body.website_hp && String(body.website_hp).trim() !== "") {
      return NextResponse.json({ ok: true, id: "filtered" });
    }

    const full_name = String(body.full_name ?? "").trim();
    const phone = String(body.phone ?? "").trim() || "Voice Call";
    const email = String(body.email ?? "").trim();
    const company = String(body.company ?? "").trim() || "Not provided";
    const message = String(body.message ?? "").trim();
    const consent = body.consent === undefined ? true : Boolean(body.consent);

    if (!full_name || !email || !consent) {
      return NextResponse.json(
        { error: "Please complete your name and email." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    const record: LeadRecord = {
      id: crypto.randomUUID(),
      full_name,
      phone,
      email,
      company,
      message: message || undefined,
      consent,
      utm_source: body.utm_source ? String(body.utm_source) : undefined,
      utm_medium: body.utm_medium ? String(body.utm_medium) : undefined,
      utm_campaign: body.utm_campaign ? String(body.utm_campaign) : undefined,
      utm_term: body.utm_term ? String(body.utm_term) : undefined,
      gclid: body.gclid ? String(body.gclid) : undefined,
      fbclid: body.fbclid ? String(body.fbclid) : undefined,
      fbp: body.fbp ? String(body.fbp) : undefined,
      fbc: body.fbc ? String(body.fbc) : undefined,
      event_id: body.event_id ? String(body.event_id) : crypto.randomUUID(),
      landing_page: body.landing_page ? String(body.landing_page) : undefined,
      page_title: body.page_title ? String(body.page_title) : undefined,
      status: "new",
      created_at: new Date().toISOString(),
    };

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error } = await supabase.from("leads").insert({
        id: record.id,
        full_name: record.full_name,
        phone: record.phone,
        email: record.email,
        company: record.company,
        message: record.message ?? null,
        consent: record.consent,
        utm_source: record.utm_source ?? null,
        utm_medium: record.utm_medium ?? null,
        utm_campaign: record.utm_campaign ?? null,
        utm_term: record.utm_term ?? null,
        gclid: record.gclid ?? null,
        fbclid: record.fbclid ?? null,
        fbp: record.fbp ?? null,
        fbc: record.fbc ?? null,
        event_id: record.event_id ?? null,
        landing_page: record.landing_page ?? null,
        page_title: record.page_title ?? null,
        status: record.status,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else {
      const db = readLocalDb();
      db.leads.unshift(record);
      writeLocalDb(db);
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;
    const userAgent = request.headers.get("user-agent") || undefined;

    await Promise.allSettled([
      notifyWebhook("lead.created", record),
      sendMetaCapiEvent({
        eventName: "Lead",
        eventId: record.event_id || record.id,
        eventSourceUrl: record.landing_page,
        email: record.email,
        phone: record.phone,
        fullName: record.full_name,
        fbp: record.fbp,
        fbc: record.fbc,
        clientIp,
        userAgent,
        customData: { company: record.company },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      id: record.id,
      storage: supabase ? "supabase" : "local",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
