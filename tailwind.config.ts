import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* ── Ethno Modern palette — themed via CSS variables (globals.css) ── */
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        card: "rgb(var(--c-card) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        onpri: "rgb(var(--c-onpri) / <alpha-value>)",
        brand: "rgb(var(--c-brand) / <alpha-value>)",
        ivory: { DEFAULT: "rgb(var(--c-ivory) / <alpha-value>)", 50: "rgb(var(--c-ivory-50) / <alpha-value>)", 100: "rgb(var(--c-ivory-100) / <alpha-value>)", 200: "rgb(var(--c-ivory-200) / <alpha-value>)" },
        forest: { DEFAULT: "rgb(var(--c-forest) / <alpha-value>)", 50: "rgb(var(--c-forest-50) / <alpha-value>)", 100: "rgb(var(--c-forest-100) / <alpha-value>)", 200: "rgb(var(--c-forest-200) / <alpha-value>)", 600: "rgb(var(--c-forest-600) / <alpha-value>)", 700: "rgb(var(--c-forest-700) / <alpha-value>)", 800: "rgb(var(--c-forest-800) / <alpha-value>)", 900: "rgb(var(--c-forest-900) / <alpha-value>)" },
        sage: { DEFAULT: "rgb(var(--c-sage) / <alpha-value>)", 50: "rgb(var(--c-sage-50) / <alpha-value>)", 100: "rgb(var(--c-sage-100) / <alpha-value>)", 200: "rgb(var(--c-sage-200) / <alpha-value>)", 300: "rgb(var(--c-sage-300) / <alpha-value>)", 500: "rgb(var(--c-sage-500) / <alpha-value>)", 600: "rgb(var(--c-sage-600) / <alpha-value>)" },
        gold: { DEFAULT: "rgb(var(--c-gold) / <alpha-value>)", 50: "rgb(var(--c-gold-50) / <alpha-value>)", 100: "rgb(var(--c-gold-100) / <alpha-value>)", 200: "rgb(var(--c-gold-200) / <alpha-value>)", 300: "rgb(var(--c-gold-300) / <alpha-value>)", 500: "rgb(var(--c-gold-500) / <alpha-value>)", 600: "rgb(var(--c-gold-600) / <alpha-value>)", 700: "rgb(var(--c-gold-700) / <alpha-value>)" },
        line: { DEFAULT: "rgb(var(--c-line) / <alpha-value>)", soft: "rgb(var(--c-line-soft) / <alpha-value>)", strong: "rgb(var(--c-line-strong) / <alpha-value>)" },
        ink: { DEFAULT: "rgb(var(--c-ink) / <alpha-value>)", muted: "rgb(var(--c-ink-muted) / <alpha-value>)", soft: "rgb(var(--c-ink-soft) / <alpha-value>)" },
        wine: { DEFAULT: "rgb(var(--c-wine) / <alpha-value>)", 50: "rgb(var(--c-wine-50) / <alpha-value>)" },
        danger: { DEFAULT: "rgb(var(--c-danger) / <alpha-value>)", 50: "rgb(var(--c-danger-50) / <alpha-value>)", 100: "rgb(var(--c-danger-100) / <alpha-value>)", 200: "rgb(var(--c-danger-200) / <alpha-value>)", 400: "rgb(var(--c-danger-400) / <alpha-value>)", 700: "rgb(var(--c-danger-700) / <alpha-value>)" },
      },
      fontFamily: {
        sans: ["Noto Sans", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        display: ["Noto Serif", "Georgia", "Times New Roman", "serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: { xl: "12px", "2xl": "14px", "3xl": "20px" },
      letterSpacing: { eyebrow: "0.18em" },
      boxShadow: {
        card: "0 1px 2px rgb(var(--c-shadow) / 0.05), 0 10px 28px -16px rgb(var(--c-shadow) / 0.14)",
        lift: "0 2px 6px rgb(var(--c-shadow) / 0.06), 0 20px 44px -18px rgb(var(--c-shadow) / 0.26)",
        inset: "inset 0 0 0 1px rgb(var(--c-shadow) / 0.06)",
        gold: "0 0 0 1px rgb(var(--c-gold) / 0.35), 0 8px 24px -10px rgb(var(--c-gold) / 0.45)",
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
      animation: { shout: "shout 1.8s ease-out forwards", hop: "hop .45s ease-in-out infinite", confetti: "confetti 2.6s ease-in forwards", pop: "pop .45s ease-out both", shake: "shake .35s ease-in-out", "fly-away": "flyAway .7s ease-in forwards", "fade-up": "fade-up .35s ease-out both", "pulse-dot": "pulseDot 1.2s infinite ease-in-out", "spin-slow": "spin-slow 140s linear infinite", shimmer: "shimmer 1.6s infinite" },
    },
  },
  plugins: [],
};
export default config;
