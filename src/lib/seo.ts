export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://cosmoshift-nu.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "Cosmoshift";
export const SITE_TAGLINE = "Autonomous AI Systems & Automation Agency Dubai";
export const SITE_DESCRIPTION =
  "You run the business. Cosmoshift's AI systems run the busywork—24/7 AI voice receptionists, WhatsApp & Instagram DM setters, CRM pipelines, and custom web & mobile apps built in Dubai, UAE.";

export const HOME_FAQS = [
  {
    q: "How long does the free AI audit call take?",
    a: "Exactly 30 minutes. No slide deck or hard sales pitch—it's a focused working conversation about your tools, bottlenecks, and quickest ROI wins.",
  },
  {
    q: "Do you build on official WhatsApp & Instagram APIs?",
    a: "Yes. Through our Engine Room partnership, DM Setter flows run on official Meta Graph APIs and WhatsApp Business API in both English and Arabic—with zero ban risk.",
  },
  {
    q: "Can you integrate with our existing CRM and accounting tools?",
    a: "Yes. We connect HubSpot, Zoho CRM, Pipedrive, GoHighLevel, Salesforce, Supabase, Google Workspace, and custom APIs without forcing a rip-and-replace migration.",
  },
  {
    q: "Will an AI agent have unchecked control over our systems?",
    a: "No. Permissions are strictly scoped to each task, and sensitive actions (such as refunds, payouts, or external approvals) can be configured for human-in-the-loop sign-off.",
  },
  {
    q: "How quickly do systems go live?",
    a: "Most core AI Receptionist, DM Setter, and CRM workflows go live in 3 to 7 business days. Custom web platforms or mobile apps follow a milestone delivery schedule.",
  },
  {
    q: "Can Cosmoshift also build our custom website or mobile app?",
    a: "Yes. Alongside AI agents and workflow automation, our joint delivery team builds Next.js web applications, client portals, e-commerce sites, and mobile apps.",
  },
  {
    q: "What happens after the audit if we don't move forward?",
    a: "Nothing—no spam or aggressive follow-up. You leave with a clear map of what can be automated and what ROI to expect.",
  },
] as const;
