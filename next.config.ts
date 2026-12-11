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
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
