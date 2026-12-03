import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F5F1E8",
        forest: { DEFAULT: "#244538", 50: "#EEF3F0", 100: "#DCE6E0", 600: "#2E5546", 700: "#244538", 800: "#1B342A", 900: "#13261F" },
        sage: { DEFAULT: "#617D68", 50: "#F0F4F1", 100: "#E1E9E3", 200: "#C4D3C8", 500: "#617D68", 600: "#506A57" },
        gold: { DEFAULT: "#B99A60", 50: "#F8F3EA", 100: "#F0E6D2", 200: "#E2CFA8", 500: "#B99A60", 600: "#9D8150", 700: "#7E6740" },
        surface: "#E8E4D9",
        ink: { DEFAULT: "#26342D", muted: "#7D817A" },
      },
      fontFamily: {
        sans: ["Manrope", "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
      },
      borderRadius: { xl: "14px", "2xl": "18px" },
      boxShadow: {
        card: "0 1px 2px rgba(38,52,45,0.04), 0 4px 16px rgba(38,52,45,0.05)",
        lift: "0 2px 4px rgba(38,52,45,0.05), 0 12px 32px rgba(38,52,45,0.09)",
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
      },
      animation: { shout: "shout 1.8s ease-out forwards", hop: "hop .45s ease-in-out infinite", confetti: "confetti 2.6s ease-in forwards", pop: "pop .45s ease-out both", shake: "shake .35s ease-in-out", "fly-away": "flyAway .7s ease-in forwards", "fade-up": "fade-up .35s ease-out both", "pulse-dot": "pulseDot 1.2s infinite ease-in-out" },
    },
  },
  plugins: [],
};
export default config;
