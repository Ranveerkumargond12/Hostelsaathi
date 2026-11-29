/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF4B2B',
          'orange-hover': '#e63e20',
          purple: '#20002E',
          'purple-light': '#35004d',
          lavender: '#E6E6FA',
          bg: '#F8F7FC',
          dark: '#333333',
          muted: '#888888',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -10px rgba(32, 0, 46, 0.08)',
        'orange-glow': '0 10px 25px -5px rgba(255, 75, 43, 0.35)',
      },
    },
  },
  plugins: [],
};
