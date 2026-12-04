import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const DESCRIPTION =
  "Педагогикалық мамандықта білім алып жүрген студенттер мен мұғалімдерге арналған цифрлық білім беру және тәжірибе алаңы: интерактивті лекциялар, ойын тапсырмалары, AI симуляциялар, виртуалды сынып және құзыреттер диагностикасы.";

export const metadata: Metadata = {
  title: { default: "TEACHER · LAB — педагогтің цифрлық зертханасы", template: "%s · TEACHER · LAB" },
  description: DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  applicationName: "TEACHER · LAB",
  keywords: ["TEACHER LAB", "педагогика", "мұғалім", "болашақ мұғалім", "цифрлық зертхана", "AI симуляция", "виртуалды сынып", "VR мектеп", "интерактивті лекциялар", "құзыреттер диагностикасы"],
  robots: { index: true, follow: true },
  openGraph: { type: "website", locale: "kk_KZ", url: "/", siteName: "TEACHER · LAB", title: "TEACHER · LAB — педагогтің цифрлық зертханасы", description: DESCRIPTION },
  // Google Search Console: set GOOGLE_SITE_VERIFICATION in Vercel (the code from the "HTML tag" method)
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION.trim() } : undefined,
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Runs before first paint: saved choice → system preference → day. */
const THEME_SCRIPT = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem("tl-theme")}catch(e){}if(t!=="dark"&&t!=="light"){t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="dark"?"#191C1B":"#F2EDE2"})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk" data-theme="light" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#F2EDE2" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600&family=Noto+Serif:wght@600&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen font-sans">
        <div className="ornament-layer" aria-hidden><i className="orn-b" /><i className="orn-a" /></div>
        {children}
      </body>
    </html>
  );
}
