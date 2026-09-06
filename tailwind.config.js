/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./client/**/*.{html, js}"],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        line: "rgb(var(--color-line) / <alpha-value>)",
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        "accent-ink": "rgb(var(--color-accent-ink) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', "sans-serif"],
        display: ['"Space Grotesk"', "sans-serif"],
      },
      boxShadow: {
        dialog: "0 24px 70px rgb(0 0 0 / 0.28)",
      },
    },
  },
  plugins: [],
};
