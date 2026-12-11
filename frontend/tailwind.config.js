/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#142D50',
        royal: '#2563EB',
        canvas: '#F5F7FB',
        saffron: '#F59E0B',
        emerald: {
          brand: '#16A34A',
        },
        ink: {
          primary: '#172B4D',
          secondary: '#64748B',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(20, 45, 80, 0.06), 0 4px 16px rgba(20, 45, 80, 0.04)',
        elevated: '0 10px 30px rgba(20, 45, 80, 0.08)',
      },
    },
  },
  plugins: [],
};
