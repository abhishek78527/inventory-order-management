/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', "sans-serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#1a1b18",
        paper: "#f7f5ef",
        accent: {
          DEFAULT: "#1f6f54",
          dark: "#175341",
        },
        warn: "#b45309",
      },
    },
  },
  plugins: [],
};
