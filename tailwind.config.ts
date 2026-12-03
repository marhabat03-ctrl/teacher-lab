import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* ── Ethno Modern palette ─────────────────────────────── */
        canvas: "#F4F0E7", // Warm Ivory — main background
        ivory: { DEFAULT: "#F4F0E7", 50: "#FAF8F3", 100: "#F4F0E7", 200: "#EAE4D6" },
        forest: { DEFAULT: "#203D32", 50: "#EDF2EE", 100: "#DCE5DC", 200: "#B9CBBE", 600: "#2A4C3F", 700: "#203D32", 800: "#18302A", 900: "#10211A" },
        sage: { DEFAULT: "#5E7B68", 50: "#EEF3EE", 100: "#DCE5DC", 200: "#C3D2C5", 300: "#A6BCAA", 500: "#5E7B68", 600: "#4C6655" },
        gold: { DEFAULT: "#B69A63", 50: "#F8F4EA", 100: "#F0E7D3", 200: "#E2D0A9", 300: "#CDB37E", 500: "#B69A63", 600: "#977D4C", 700: "#76613A" },
        surface: "#ECE7DB",
        line: { DEFAULT: "#E4DED0", soft: "#EEE9DE", strong: "#D5CDBA" },
        ink: { DEFAULT: "#303A34", muted: "#5D6862", soft: "#7C857F" },
        danger: { DEFAULT: "#9B3B2F", 50: "#FBF0EE", 100: "#F6DCD5", 200: "#ECC9C2", 400: "#C9867B", 700: "#7F3026" },
      },
      fontFamily: {
        sans: ["Manrope", "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: { xl: "14px", "2xl": "18px", "3xl": "24px" },
      letterSpacing: { eyebrow: "0.18em" },
      boxShadow: {
        card: "0 1px 0 rgba(32,61,50,0.03), 0 1px 3px rgba(32,61,50,0.05), 0 8px 24px -12px rgba(32,61,50,0.08)",
        lift: "0 2px 6px rgba(32,61,50,0.05), 0 18px 40px -16px rgba(32,61,50,0.18)",
        inset: "inset 0 0 0 1px rgba(32,61,50,0.06)",
        gold: "0 0 0 1px rgba(182,154,99,0.35), 0 8px 24px -10px rgba(182,154,99,0.45)",
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shout: { "0%": { transform: "scale(0.3) rotate(-8deg)", opacity: "0" }, "20%": { transform: "scale(1.15) rotate(3deg)", opacity: "1" }, "35%": { transform: "scale(1) rotate(-2deg)" }, "80%": { transform: "scale(1)", opacity: "1" }, "100%": { transform: "scale(0.9) translateY(-10px)", opacity: "0" } },
        hop: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-7px)" } },
        confetti: { "0%": { transform: "translateY(0) rotate(0deg)", opacity: "1" }, "100%": { transform: "translateY(105vh) rotate(720deg)", opacity: "0.2" } },
        pop: { "0%": { transform: "scale(0.6)", opacity: "0" }, "60%": { transform: "scale(1.12)", opacity: "1" }, "100%": { transform: "scale(1)" } },
        shake: { "0%,100%": { transform: "translateX(0)" }, "25%": { transform: "translateX(-6px)" }, "75%": { transform: "translateX(6px)" } },
        flyAway: { "0%": { transform: "translate(0,0) rotate(0)", opacity: "1" }, "100%": { transform: "translate(60px,-90px) rotate(260deg)", opacity: "0" } },
        pulseDot: { "0%,80%,100%": { opacity: "0.25" }, "40%": { opacity: "1" } },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "draw-in": { "0%": { strokeDashoffset: "1" }, "100%": { strokeDashoffset: "0" } },
      },
      animation: { shout: "shout 1.8s ease-out forwards", hop: "hop .45s ease-in-out infinite", confetti: "confetti 2.6s ease-in forwards", pop: "pop .45s ease-out both", shake: "shake .35s ease-in-out", "fly-away": "flyAway .7s ease-in forwards", "fade-up": "fade-up .35s ease-out both", "pulse-dot": "pulseDot 1.2s infinite ease-in-out", "spin-slow": "spin-slow 60s linear infinite", shimmer: "shimmer 1.6s infinite" },
    },
  },
  plugins: [],
};
export default config;
