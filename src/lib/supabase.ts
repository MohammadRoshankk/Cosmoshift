import { createClient, SupabaseClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";
import fs from "node:fs";
import path from "node:path";

let cachedAdmin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes("your-project-id")) {
    return null;
  }

  if (!cachedAdmin) {
    cachedAdmin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedAdmin;
}

export interface LeadRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  company: string;
  message?: string;
  consent: boolean;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  gclid?: string;
  fbclid?: string;
  fbp?: string;
  fbc?: string;
  event_id?: string;
  landing_page?: string;
  page_title?: string;
  status: string;
  created_at: string;
}

export interface BookingRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  company: string;
  notes?: string;
  booking_date: string;
  time_slot: string;
  timezone: string;
  gclid?: string;
  fbclid?: string;
  fbp?: string;
  fbc?: string;
  event_id?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  status: string;
  created_at: string;
}

interface LocalDb {
  leads: LeadRecord[];
  bookings: BookingRecord[];
}

const LOCAL_DB_PATH = path.join(process.cwd(), ".data", "local-db.json");

export function readLocalDb(): LocalDb {
  try {
    if (!fs.existsSync(LOCAL_DB_PATH)) {
      return { leads: [], bookings: [] };
    }
    const raw = fs.readFileSync(LOCAL_DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  } catch {
    return { leads: [], bookings: [] };
  }
}

export function writeLocalDb(db: LocalDb): void {
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

async function sendGmailAlert(event: string, payload: LeadRecord | BookingRecord): Promise<void> {
  const gmailUser = process.env.GMAIL_USER || "cosmoshift8@gmail.com";
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (!gmailPass || gmailPass.trim() === "") return;

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPass.trim(),
      },
    });

    const isBooking = event === "booking.confirmed";
    const booking = isBooking ? (payload as BookingRecord) : null;
    const lead = !isBooking ? (payload as LeadRecord) : null;

    const subject = isBooking
      ? `[Cosmoshift Booking] ${booking?.full_name} — ${booking?.booking_date} ${booking?.time_slot} GST`
      : `[Cosmoshift Lead] ${payload.full_name} (${payload.company})`;

    const lines = [
      `Event: ${event}`,
      `Name: ${payload.full_name}`,
      `Email: ${payload.email}`,
      `Phone / WhatsApp: ${payload.phone}`,
      `Company / Business: ${payload.company}`,
      booking ? `Slot: ${booking.booking_date} at ${booking.time_slot} (${booking.timezone})` : null,
      booking?.notes ? `Notes: ${booking.notes}` : null,
      lead?.message ? `Message: ${lead.message}` : null,
      payload.gclid ? `GCLID: ${payload.gclid}` : null,
      payload.utm_campaign ? `UTM Campaign: ${payload.utm_campaign}` : null,
      `Created: ${payload.created_at}`,
    ]
      .filter(Boolean)
      .join("\n");

    await transporter.sendMail({
      from: `Cosmoshift Alerts <${gmailUser}>`,
      to: gmailUser,
      subject,
      text: lines,
    });

    // Also send confirmation email to the client when they book a calendar slot
    if (isBooking && booking?.email) {
      await transporter.sendMail({
        from: `Cosmoshift Dubai <${gmailUser}>`,
        to: booking.email,
        subject: `Confirmed: Cosmoshift AI Strategy Call (${booking.booking_date} at ${booking.time_slot} GST)`,
        text: [
          `Hi ${booking.full_name},`,
          "",
          `Your free 30-minute Cosmoshift AI Strategy Call is confirmed for:`,
          `Date: ${booking.booking_date}`,
          `Time: ${booking.time_slot} (Dubai / GST, UTC+4)`,
          "",
          `If you need to reschedule or send workflow notes ahead of time, reply to this email or WhatsApp us at +971 56 747 4001.`,
          "",
          `Best regards,`,
          `Cosmoshift Team · Dubai, UAE`,
        ].join("\n"),
      });
    }
  } catch {
    // Non-blocking email notification
  }
}

export async function notifyWebhook(event: string, payload: LeadRecord | BookingRecord): Promise<void> {
  const tasks: Promise<unknown>[] = [sendGmailAlert(event, payload)];

  const webhookUrl = process.env.COSMOSHIFT_WEBHOOK_URL;
  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, payload, recipient: "cosmoshift8@gmail.com" }),
      }).catch(() => {})
    );
  }

  await Promise.allSettled(tasks);
}
