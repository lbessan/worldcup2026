import type { Config } from "tailwindcss";

/**
 * Paleta inspirada en la identidad visual oficial FIFA World Cup 2026.
 * Colores principales tomados del wordmark oficial:
 *   - purple eléctrico (fondo dominante)
 *   - red brillante (acento principal)
 *   - lime (acento secundario)
 *   - gold (la copa)
 *
 * Mantenemos cyan/magenta del esquema anterior como acentos UI
 * (las "chips" de estado y los enlaces se ven bien con esos tonos).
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
          // Paleta oficial 2026
          purple:  "#6E2BFF",
          red:     "#E81A2C",
          lime:    "#C6FF3D",
          gold:    "#D4AF37",
          // Acentos UI
          cyan:    "#00C2FF",
          magenta: "#FF2A7F",
          orange:  "#FF7A1A",
          // Fondos
          ink:     "#0B0F1F",
          paper:   "#F4F1EA",
          slate:   "#1A2138",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        // Gradiente del wordmark oficial: purple → red → lime
        "wc-gradient":
          "linear-gradient(135deg, #6E2BFF 0%, #E81A2C 55%, #C6FF3D 100%)",
        "wc-gradient-soft":
          "linear-gradient(135deg, rgba(110,43,255,0.20) 0%, rgba(232,26,44,0.18) 55%, rgba(198,255,61,0.12) 100%)",
        "wc-radial":
          "radial-gradient(circle at 50% 0%, rgba(110,43,255,0.30), transparent 60%)",
      },
      boxShadow: {
        "wc-glow":      "0 0 40px -8px rgba(110,43,255,0.65)",
        "wc-glow-red":  "0 0 40px -8px rgba(232,26,44,0.55)",
        "wc-glow-lime": "0 0 40px -8px rgba(198,255,61,0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
