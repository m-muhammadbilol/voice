/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      boxShadow: {
        glow: "0 0 40px rgba(90, 160, 255, 0.35)",
        glowWarm: "0 0 45px rgba(255, 170, 70, 0.35)"
      }
    }
  },
  plugins: []
};
