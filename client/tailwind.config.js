/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0B1B3F',
          900: '#081431',
          800: '#0B1B3F',
          700: '#12265A',
          600: '#1A3475',
        },
        brand: {
          DEFAULT: '#2F5BEA',
          600: '#2449c9',
          400: '#5B7CF5',
        },
        cyanx: '#38BDF8',
        lightbg: '#F4F7FC',
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '20px',
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(11, 27, 63, 0.15)',
        lift: '0 24px 48px -16px rgba(11, 27, 63, 0.22)',
        glass: '0 8px 32px rgba(11, 27, 63, 0.12)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out both',
      },
    },
  },
  plugins: [],
};
