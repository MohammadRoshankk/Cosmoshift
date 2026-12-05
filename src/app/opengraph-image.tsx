import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #050811 0%, #0D1117 60%, #091E17 100%)",
          padding: "64px 72px",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              background: "#DCF263",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#0D1117",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            C
          </div>
          <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Cosmoshift.
          </span>
          <span
            style={{
              marginLeft: "16px",
              borderRadius: "999px",
              border: "1px solid rgba(22,199,132,0.4)",
              background: "rgba(22,199,132,0.12)",
              color: "#16C784",
              padding: "6px 16px",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            DUBAI, UAE
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Autonomous AI Systems</span>
            <span style={{ color: "#16C784" }}>Built for Dubai Teams.</span>
          </div>
          <div style={{ fontSize: "24px", color: "#94A3B8", maxWidth: "880px" }}>
            24/7 AI Voice Receptionists, WhatsApp &amp; IG DM Setters, CRM Pipelines, and Custom
            Web &amp; Mobile Apps.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "20px", color: "#DCF263", fontWeight: 600 }}>
            Book Your Free 30-Min AI Audit
          </span>
          <span style={{ fontSize: "18px", color: "#94A3B8" }}>+971 56 747 4001</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
