import type { Metadata } from "next";
import { cookies } from "next/headers";
import { isTheme, themeKey } from "../lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Experience, projects, and the tools behind them.",
  verification: {
    google: "uHMFsRZ4I6TjcvpgxXFfg8ctEDKfap4MkOgbRwi0DPo",
  },
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const savedTheme = (await cookies()).get(themeKey)?.value;
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme={isTheme(savedTheme) ? savedTheme : undefined} suppressHydrationWarning>
      <body>
        <script src="/theme-preference.js" async />
        {children}
      </body>
    </html>
  );
}
