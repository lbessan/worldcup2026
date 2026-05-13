import type { Config } from "tailwindcss";

/**
 * Paleta inspirada en la identidad visual oficial FIFA World Cup 2026.
 * Colores principales: cyan eléctrico, magenta, lima, naranja y un fondo
 * oscuro azul casi negro. Tipografía bold sans-serif (Inter como fallback,
 * la oficial "Solar" no es de uso público).
 */
const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        wc: {
          cyan:    "#00C2FF",
          magenta: "#FF2A7F",
          lime:    "#C6FF3D",
          orange:  "#FF7A1A",
          ink:     "#0B0F1F",  // fondo oscuro
          paper:   "#F4F1EA",  // crema oficial
          slate:   "#1A2138",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "wc-gradient":
          "linear-gradient(135deg, #00C2FF 0%, #FF2A7F 50%, #FF7A1A 100%)",
        "wc-gradient-soft":
          "linear-gradient(135deg, rgba(0,194,255,0.15) 0%, rgba(255,42,127,0.15) 100%)",
      },
      boxShadow: {
        "wc-glow": "0 0 40px -10px rgba(0,194,255,0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
