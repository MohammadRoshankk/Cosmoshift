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
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <svg
            width="64"
            height="36"
            viewBox="0 0 275 156"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M158 0H64C28.6538 0 0 28.6538 0 64C0 99.3462 28.6538 128 64 128H128L157 97H64C45.7746 97 31 82.2254 31 64C31 45.7746 45.7746 31 64 31H127L158 0Z"
              fill="#FFFFFF"
            />
            <path
              d="M153 29H229C253.853 29 274 44.5 274 58H124L153 29Z"
              fill="#FFFFFF"
            />
            <path
              d="M123 69H239C260 69 275 88 275 112.5C275 136.5 255 156 228 156H119L149 126H228C236.5 126 243 119.5 243 111.5C243 103.5 236.5 97 228 97H151L123 69Z"
              fill="#FFFFFF"
            />
          </svg>
          <span style={{ fontSize: "24px", fontWeight: 600, letterSpacing: "0.24em" }}>
            COSMOSHIFT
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
