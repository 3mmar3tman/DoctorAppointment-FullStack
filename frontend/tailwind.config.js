/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#F2F6FA",
          100: "#E3EBF3",
          600: "#244A68",
          700: "#1D3E59",
          800: "#17324D",
          900: "#10263A",
        },
        medical: {
          50: "#EFF9FC",
          100: "#DDF1F7",
          500: "#2878A8",
          600: "#21678F",
          700: "#1B5577",
        },
        teal: {
          50: "#ECFAF8",
          100: "#D2F3EF",
          300: "#5EEAD4",
          500: "#19A7A1",
          600: "#0E7370",
          700: "#10716D",
          800: "#0B625F",
        },
        canvas: "#F5F8FB",
        ink: "#263445",
        muted: "#5B6B7C",
        gold: "#C8A96A",
      },
      fontFamily: {
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 12px 40px rgba(23, 50, 77, 0.08)",
        card: "0 6px 24px rgba(23, 50, 77, 0.07)",
        lift: "0 18px 45px rgba(23, 50, 77, 0.13)",
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
    },
  },
  plugins: [],
};
