/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        glow: {
          500: '#10b981', // Emerald text
          // This allows dynamic glowing colors if we use it
        }
      },
      boxShadow: {
        'glow-on': '0 0 15px 5px rgba(16, 185, 129, 0.4)', // Glowing green
      }
    },
  },
  plugins: [],
}
