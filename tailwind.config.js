/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#0B0E14', paper: '#F3F5F8', accent: '#8FB8FF' },
      fontFamily: { sans: ['Inter Variable', 'Inter', 'sans-serif'], serif: ['Fraunces Variable', 'Fraunces', 'serif'] },
    },
  },
};
