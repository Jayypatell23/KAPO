import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./game/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sky: {
          brand: "#1BA8F0",
          bright: "#56C5FF",
          pale: "#CFEFFF",
        },
        navy: {
          brand: "#0B1D3A",
          deep: "#061124",
          surface: "#12294D",
        },
        saffron: {
          brand: "#FF6B1A",
          bright: "#FF8A3D",
          deep: "#D94D00",
        },
        marigold: {
          brand: "#FFC933",
          warm: "#FFD966",
        },
        crimson: {
          cut: "#EF233C",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "0 12px 32px rgba(6, 17, 36, 0.28)",
        saffron: "0 10px 28px rgba(255, 107, 26, 0.35)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(-1deg)" },
          "50%": { transform: "translateY(-8px) rotate(1.5deg)" },
        },
        rotatePhone: {
          "0%, 20%": { transform: "rotate(0deg)" },
          "55%, 80%": { transform: "rotate(-90deg)" },
          "100%": { transform: "rotate(0deg)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        "rotate-phone": "rotatePhone 2.8s ease-in-out infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
