/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        go: {
          primary: '#22C55E',
          secondary: '#16A34A',
          accent: '#F97316',
          surface: '#F9FAFB',
        },
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.10)',
      },
      backgroundImage: {
        'go-radial':
          'radial-gradient(circle at top left, rgba(34,197,94,0.24), transparent 35%), radial-gradient(circle at top right, rgba(249,115,22,0.18), transparent 22%), linear-gradient(180deg, #F9FAFB 0%, #EEFDF3 100%)',
      },
    },
  },
  plugins: [],
};

