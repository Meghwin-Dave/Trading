/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#00d084',
          red: '#ff4d6d',
          blue: '#3b82f6',
          purple: '#8b5cf6',
        },
      },
      animation: {
        pulse_glow_green: 'pulse_glow_green 2s ease-in-out infinite',
        pulse_glow_red: 'pulse_glow_red 2s ease-in-out infinite',
        slide_in: 'slide_in 0.4s ease-out',
        fade_in: 'fade_in 0.3s ease-out',
      },
      keyframes: {
        pulse_glow_green: {
          '0%,100%': { boxShadow: '0 0 8px 2px rgba(0,208,132,0.3)' },
          '50%': { boxShadow: '0 0 24px 8px rgba(0,208,132,0.6)' },
        },
        pulse_glow_red: {
          '0%,100%': { boxShadow: '0 0 8px 2px rgba(255,77,109,0.3)' },
          '50%': { boxShadow: '0 0 24px 8px rgba(255,77,109,0.6)' },
        },
        slide_in: {
          from: { opacity: '0', transform: 'translateY(-12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fade_in: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}


