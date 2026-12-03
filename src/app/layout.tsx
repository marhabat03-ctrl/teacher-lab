import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TEACHER LAB — болашақ педагогтің цифрлық зертханасы", template: "%s · TEACHER LAB" },
  description: "Бастауыш білім беру педагогикасы мамандығының студенттеріне арналған цифрлық білім беру зертханасы: лекциялар, ойын тапсырмалары, AI симуляциялар, виртуалды сынып және педагогикалық диагностика.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Runs before first paint: saved choice → system preference → day. */
const THEME_SCRIPT = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem("tl-theme")}catch(e){}if(t!=="dark"&&t!=="light"){t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="dark"?"#140C0E":"#FCFAFB"})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk" data-theme="light" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#FCFAFB" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600;700;800&display=swap&subset=cyrillic,cyrillic-ext" rel="stylesheet" />
      </head>
      <body className="min-h-screen font-sans">
        <div className="ornament-layer" aria-hidden><i className="orn-b" /><i className="orn-a" /></div>
        {children}
      </body>
    </html>
  );
}
