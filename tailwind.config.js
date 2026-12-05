/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effdf9",
          100: "#d2f8ee",
          200: "#a7efdc",
          300: "#70e2c5",
          400: "#3ad4b0",
          500: "#19c7a2",
          600: "#12a987",
          700: "#0e876e",
          800: "#106b59",
          900: "#105849"
        }
      },
      fontFamily: {
        sans: ["Hind Siliguri", "Noto Sans Bengali", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};