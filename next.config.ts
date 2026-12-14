import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
    // demo mode receives direct uploads through /api/uploads (Supabase mode uploads straight to storage)
    middlewareClientMaxBodySize: "55mb",
  },
  // «Көкшетау» 360° VR tour: a separate Vite app (kokshetau-vr/) built into public/kokshetau.
  async rewrites() {
    return [
      { source: "/kokshetau", destination: "/kokshetau/index.html" },
      { source: "/kokshetau/", destination: "/kokshetau/index.html" },
    ];
  },
  async redirects() {
    // «/digital-simulator» деп терілсе де симулятор дұрыс ашылуы үшін (салыстырмалы жолдар index.html-ге қатысты)
    return [
      { source: "/digital-simulator", destination: "/digital-simulator/index.html", permanent: false },
      { source: "/campus", destination: "/digital-simulator/index.html", permanent: false },
      { source: "/campus2", destination: "/digital-simulator/index.html?only=meeting", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Сайттың беттерін басқа сайттар ішіне салуға болмайды
        source: "/((?!digital-simulator/|kokshetau).*)",
        headers: [{ key: "X-Frame-Options", value: "DENY" }],
      },
      {
        // Цифрлық кампус симуляторы «/digital-campus» бетінің ішінде (iframe) ашылады
        source: "/digital-simulator/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
      {
        // «Көкшетау» VR саяхаты «/vr-kokshetau» бетінің ішінде (iframe) ашылады
        source: "/kokshetau/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
};

export default nextConfig;
