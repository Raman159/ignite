const colors = {
  ink: "var(--color-text)",
  accent: "var(--color-accent)",
  "accent-soft": "var(--color-accent-soft)",
  muted: "var(--color-text-secondary)",
  canvas: "var(--color-background)",
  surface: "var(--color-surface)",
  border: "var(--color-border)",
  gray: {
    50: "#fbfaf7",
    100: "#f3f2ed",
    200: "var(--color-border)",
    400: "var(--color-text-secondary)",
    600: "#6f6d66",
  },
  orange: {
    50: "var(--color-accent-soft)",
    100: "#eadcff",
    200: "#d8c2ff",
    700: "var(--color-accent-hover)",
  },
};

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors,
      fontFamily: {
        sans: ["Nunito Sans", "sans-serif"],
        display: ["DM Serif Display", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};