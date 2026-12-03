import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TEACHER LAB — болашақ педагогтің цифрлық зертханасы", template: "%s · TEACHER LAB" },
  description: "Бастауыш білім беру педагогикасы мамандығының студенттеріне арналған цифрлық білім беру зертханасы: лекциялар, ойын тапсырмалары, AI симуляциялар, виртуалды сынып және педагогикалық диагностика.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#203D32", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap&subset=cyrillic,cyrillic-ext" rel="stylesheet" />
      </head>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
