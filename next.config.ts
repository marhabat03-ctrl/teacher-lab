import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
    // demo mode receives direct uploads through /api/uploads (Supabase mode uploads straight to storage)
    middlewareClientMaxBodySize: "55mb",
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
        source: "/((?!digital-simulator/).*)",
        headers: [{ key: "X-Frame-Options", value: "DENY" }],
      },
      {
        // Цифрлық кампус симуляторы «/digital-campus» бетінің ішінде (iframe) ашылады
        source: "/digital-simulator/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
};

export default nextConfig;
