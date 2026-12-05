export interface AttributionData {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  gclid: string;
  fbclid: string;
  fbp: string;
  fbc: string;
  landing_page: string;
  page_title: string;
}

const STORAGE_KEY = "cs_attribution";

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : "";
}

export function captureAttribution(): AttributionData {
  const empty: AttributionData = {
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_term: "",
    gclid: "",
    fbclid: "",
    fbp: "",
    fbc: "",
    landing_page: "",
    page_title: "",
  };

  if (typeof window === "undefined") return empty;

  let stored: Partial<AttributionData> = {};
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) as Partial<AttributionData>;
  } catch {
    // Ignore storage access errors
  }

  const params = new URLSearchParams(window.location.search);
  const urlFbclid = params.get("fbclid") ?? "";
  const cookieFbp = readCookie("_fbp");
  let cookieFbc = readCookie("_fbc");

  if (!cookieFbc && (urlFbclid || stored.fbclid)) {
    const activeFbclid = urlFbclid || stored.fbclid;
    cookieFbc = `fb.1.${Date.now()}.${activeFbclid}`;
  }

  const merged: AttributionData = {
    utm_source: params.get("utm_source") || stored.utm_source || "",
    utm_medium: params.get("utm_medium") || stored.utm_medium || "",
    utm_campaign: params.get("utm_campaign") || stored.utm_campaign || "",
    utm_term: params.get("utm_term") || stored.utm_term || "",
    gclid: params.get("gclid") || params.get("gbraid") || stored.gclid || "",
    fbclid: urlFbclid || stored.fbclid || "",
    fbp: cookieFbp || stored.fbp || "",
    fbc: cookieFbc || stored.fbc || "",
    landing_page: stored.landing_page || window.location.href,
    page_title: document.title || stored.page_title || "Cosmoshift AI Automation Dubai",
  };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }

  return merged;
}

export function generateEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function trackMetaPixelEvent(
  eventName: "Lead" | "Schedule" | "Contact" | "ViewContent",
  params?: Record<string, unknown>,
  eventId?: string
): void {
  if (typeof window === "undefined") return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (typeof fbq !== "function") return;

  try {
    if (eventId) {
      fbq("track", eventName, params ?? {}, { eventID: eventId });
    } else {
      fbq("track", eventName, params ?? {});
    }
  } catch {
    // Non-blocking pixel call
  }
}
