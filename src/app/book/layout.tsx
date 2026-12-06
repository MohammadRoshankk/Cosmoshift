import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Book Free 30-Min AI Audit",
  description:
    "Schedule a free 30-minute Dubai AI automation audit with Cosmoshift. Map your CRM, WhatsApp, voice receptionist, and custom app ROI in one working call.",
  alternates: {
    canonical: "/book",
  },
  openGraph: {
    title: `Book Free 30-Min AI Audit | ${SITE_NAME}`,
    description:
      "Pick a 30-minute Asia/Dubai slot to map your AI voice receptionist, WhatsApp DM setter, and CRM workflows.",
    url: `${SITE_URL}/book`,
  },
};

export default function BookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
