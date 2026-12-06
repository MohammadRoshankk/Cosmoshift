import React from "react";
import { HOME_FAQS, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

export function StructuredData() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/cs-logo.svg`,
        },
        email: "cosmoshift8@gmail.com",
        telephone: "+971567474001",
        sameAs: ["https://github.com/MohammadRoshankk/Cosmoshift"],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Dubai",
          addressCountry: "AE",
        },
      },
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#service`,
        name: `${SITE_NAME} — Autonomous AI Systems Dubai`,
        url: SITE_URL,
        image: `${SITE_URL}/opengraph-image`,
        description: SITE_DESCRIPTION,
        telephone: "+971567474001",
        email: "cosmoshift8@gmail.com",
        priceRange: "$$",
        areaServed: [
          { "@type": "City", name: "Dubai" },
          { "@type": "Country", name: "United Arab Emirates" },
        ],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Dubai",
          addressRegion: "Dubai",
          addressCountry: "AE",
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "AI Automation & Digital Infrastructure Services",
          itemListElement: [
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "24/7 AI Voice Receptionist",
                description:
                  "Real-time AI voice agent for inbound qualification, appointment booking, and CRM logging.",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "WhatsApp & Instagram DM Setter",
                description:
                  "Official Meta Graph API & WhatsApp Business API automated enquiry handling in English and Arabic.",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "CRM & Workflow Automation",
                description:
                  "Automated lead sync, invoicing, and follow-up workflows for HubSpot, Zoho, GoHighLevel, and Supabase.",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Custom Web & Mobile Platforms",
                description:
                  "Custom Next.js web apps, client portals, clinical software, and Android/iOS mobile applications.",
              },
            },
          ],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "en-AE",
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: HOME_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
