import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans, Noto_Sans_Arabic } from "next/font/google";
import Script from "next/script";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/seo";
import "./globals.css";

const displayFont = Bricolage_Grotesque({
  variable: "--cs-font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const bodyFont = Plus_Jakarta_Sans({
  variable: "--cs-font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const arabicFont = Noto_Sans_Arabic({
  variable: "--cs-font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const metaDomainVerification = process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050811",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: `${SITE_NAME} | ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "AI Automation Agency Dubai",
    "AI Voice Receptionist UAE",
    "WhatsApp AI Bot Dubai",
    "Instagram DM Automation UAE",
    "CRM Workflow Automation Dubai",
    "Business Process Automation UAE",
    "Custom Web App Development Dubai",
    "Mobile App Development UAE",
    "Cosmoshift",
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "technology",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_AE",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description:
      "24/7 AI voice receptionists, WhatsApp & IG DM setters, CRM automation, and custom web & mobile apps built for Dubai businesses.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description:
      "You run the business. Cosmoshift's AI systems run the busywork—wired into your CRM & WhatsApp.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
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
      <head>
        <link
          rel="preconnect"
          href="https://www.mytaskengine.com"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://www.mytaskengine.com" />
      </head>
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
