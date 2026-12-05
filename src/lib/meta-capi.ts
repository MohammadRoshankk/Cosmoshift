import crypto from "node:crypto";

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export interface MetaCapiParams {
  eventName: "Lead" | "Schedule" | "Contact";
  eventId: string;
  eventSourceUrl?: string;
  email?: string;
  phone?: string;
  fullName?: string;
  fbp?: string;
  fbc?: string;
  clientIp?: string;
  userAgent?: string;
  customData?: Record<string, unknown>;
}

export async function sendMetaCapiEvent(params: MetaCapiParams): Promise<void> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN?.trim();

  if (!pixelId || !accessToken) return;

  const userData: Record<string, unknown> = {};
  if (params.email) userData.em = [sha256(params.email)];
  const normalizedPhone = params.phone ? normalizePhone(params.phone) : "";
  if (normalizedPhone.length >= 7) userData.ph = [sha256(normalizedPhone)];

  if (params.fullName) {
    const parts = params.fullName.trim().split(/\s+/);
    if (parts[0]) userData.fn = [sha256(parts[0])];
    if (parts.length > 1) userData.ln = [sha256(parts.slice(1).join(" "))];
  }

  if (params.fbp) userData.fbp = params.fbp;
  if (params.fbc) userData.fbc = params.fbc;
  if (params.clientIp) userData.client_ip_address = params.clientIp;
  if (params.userAgent) userData.client_user_agent = params.userAgent;

  const payload = {
    data: [
      {
        event_name: params.eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_id: params.eventId,
        event_source_url: params.eventSourceUrl || process.env.NEXT_PUBLIC_SITE_URL || "https://cosmoshift.ai",
        user_data: userData,
        custom_data: params.customData ?? {},
      },
    ],
  };

  try {
    await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  } catch {
    // Non-blocking CAPI call
  }
}
