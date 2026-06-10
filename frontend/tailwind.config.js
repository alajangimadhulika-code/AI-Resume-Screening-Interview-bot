/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1', // Indigo primary
          600: '#4f46e5',
          700: '#4338ca',
        },
        success: {
          50: '#ecfdf5',
          500: '#10b981', // Emerald
          600: '#059669',
        },
        danger: {
          50: '#fff5f5',
          500: '#f43f5e', // Rose
          600: '#e11d48',
        },
        dark: {
          900: '#0b0f19', // Sleek deep dark background
          800: '#111827', // Dark card
          700: '#1f2937', // Dark border/secondary
          600: '#374151',
          400: '#9ca3af',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-glow': 'pulseGlow 2s infinite ease-in-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6', boxShadow: '0 0 15px rgba(99, 102, 241, 0.4)' },
          '50%': { opacity: '1', boxShadow: '0 0 25px rgba(99, 102, 241, 0.8)' },
        }
      }
    },
  },
  plugins: [],
}
