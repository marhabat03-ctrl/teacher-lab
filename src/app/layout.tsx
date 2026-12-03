import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TEACHER · LAB — педагогтің цифрлық зертханасы", template: "%s · TEACHER · LAB" },
  description: "Педагогикалық мамандықта білім алып жүрген студенттер мен мұғалімдерге арналған цифрлық білім беру және тәжірибе алаңы: интерактивті лекциялар, ойын тапсырмалары, AI симуляциялар, виртуалды сынып және құзыреттер диагностикасы.",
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
