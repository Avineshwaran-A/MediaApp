/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#f0f5ff',
          100: '#e0ebff',
          200: '#c7d9fe',
          300: '#a5bcfc',
          400: '#8196f8',
          500: '#6270f1',
          600: '#4f52e5',
          700: '#4040ca',
          800: '#3535a3',
          900: '#2f3381',
          950: '#1e1f4d',
        },
        surface: {
          DEFAULT: '#0f0f14',
          card:    '#16161e',
          hover:   '#1d1d28',
          border:  '#2a2a3a',
        },
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #6270f1 0%, #8b5cf6 100%)',
        'gradient-dark':  'linear-gradient(180deg, #0f0f14 0%, #13131a 100%)',
      },
      boxShadow: {
        'glow-brand': '0 0 24px rgba(98, 112, 241, 0.35)',
        'card': '0 2px 16px rgba(0,0,0,0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in':    'fadeIn 0.4s ease-out',
        'slide-up':   'slideUp 0.35s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
