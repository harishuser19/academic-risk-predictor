/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary:  { DEFAULT: '#6366f1', dark: '#4f46e5', light: '#818cf8' },
        danger:   { DEFAULT: '#ef4444', dark: '#dc2626', light: '#fca5a5' },
        warning:  { DEFAULT: '#f59e0b', dark: '#d97706', light: '#fcd34d' },
        success:  { DEFAULT: '#10b981', dark: '#059669', light: '#6ee7b7' },
        surface:  { DEFAULT: '#1e1e2e', card: '#2a2a3f', border: '#3f3f5c' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      animation: {
        'fade-in':    'fadeIn 0.3s ease-in-out',
        'slide-up':   'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: 0 },                          to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
