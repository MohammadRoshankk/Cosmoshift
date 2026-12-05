import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans, Noto_Sans_Arabic } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const displayFont = Bricolage_Grotesque({
  variable: "--cs-font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const bodyFont = Plus_Jakarta_Sans({
  variable: "--cs-font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const arabicFont = Noto_Sans_Arabic({
  variable: "--cs-font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://cosmoshift.ai";
const metaDomainVerification = process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Cosmoshift | Autonomous AI Systems & Automation Agency Dubai",
  description:
    "You run the business. Cosmoshift's AI systems run the busywork—voice receptionists, WhatsApp & IG DM setters, CRM pipelines, and custom web & mobile apps.",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Cosmoshift",
    title: "Cosmoshift | Autonomous AI Systems & Automation Agency Dubai",
    description:
      "24/7 AI voice receptionists, WhatsApp & IG DM setters, CRM automation, and custom web & mobile apps built for Dubai businesses.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cosmoshift | Autonomous AI Systems & Automation Agency Dubai",
    description:
      "You run the business. Cosmoshift's AI systems run the busywork—wired into your CRM & WhatsApp.",
  },
  other: metaDomainVerification
    ? { "facebook-domain-verification": metaDomainVerification }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleTagId = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;
  const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const activeTag = googleTagId || googleAdsId;
  const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;

  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${arabicFont.variable} scroll-smooth`}
    >
      <body className="antialiased bg-[#050811] text-[#F8FAFC] selection:bg-[#DCF263] selection:text-[#0D1117]">
        {activeTag ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${activeTag}`}
              strategy="afterInteractive"
            />
            <Script id="cosmoshift-gtag" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                ${googleTagId ? `gtag('config', '${googleTagId}');` : ""}
                ${googleAdsId ? `gtag('config', '${googleAdsId}');` : ""}
              `}
            </Script>
          </>
        ) : null}

        {metaPixelId ? (
          <Script id="cosmoshift-meta-pixel" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${metaPixelId}');
              fbq('track', 'PageView');
            `}
          </Script>
        ) : null}
        {children}
      </body>
    </html>
  );
}
