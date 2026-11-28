/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f6ff",
          100: "#dbe9fe",
          500: "#1d4ed8",
          600: "#1743b8",
          700: "#123491",
        },
      },
    },
  },
  plugins: [],
};
