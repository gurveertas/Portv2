import type { Metadata } from "next";
import { cookies } from "next/headers";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { Suspense } from "react";
import PortfolioVisitTracker from "./portfolio-visit-tracker";
import { isTheme, themeKey } from "../lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Experience, projects, and the tools behind them.",
  verification: {
    google: "P_9iIIMfsOtnbUdTHcntXQ1G5S16hdPMy8NVLh9VJ80",
  },
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const savedTheme = (await cookies()).get(themeKey)?.value;
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme={isTheme(savedTheme) ? savedTheme : undefined} suppressHydrationWarning>
      <body>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-MGQ45NNG"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <Analytics />
        <Suspense fallback={null}>
          <PortfolioVisitTracker />
        </Suspense>
        <script src="/theme-preference.js" async />
        {children}
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-MGQ45NNG');`}
        </Script>
      </body>
    </html>
  );
}
