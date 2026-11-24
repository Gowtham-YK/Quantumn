/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        quantum: {
          950: '#050A1F',
          900: '#0F172A',
          800: '#1E293B',
          700: '#1E2A4A',
          600: '#334155',
        },
        cyber: {
          indigo: '#6366F1',
          'indigo-hover': '#4F46E5',
          violet: '#8B5CF6',
          cyan: '#06B6D4',
          fuchsia: '#EC4899',
          pink: '#EC4899',
          blue: '#6366F1',
          'blue-hover': '#4F46E5',
          'blue-light': '#818CF8',
          purple: '#8B5CF6',
        },
        risk: {
          critical: '#EF4444',
          warning: '#F59E0B',
          safe: '#10B981',
          unknown: '#6B7280',
        },
        dark: {
          900: '#050A1F',
          800: '#0F172A',
          700: '#1E293B',
          600: '#334155',
          500: '#475569',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        outfit: ['Outfit', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16,1,0.3,1)',
        'slide-right': 'slideRight 0.4s cubic-bezier(0.16,1,0.3,1)',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.16,1,0.3,1)',
        'shimmer': 'shimmer 1.5s linear infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'gradient': 'gradientShift 8s linear infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 20px rgba(99,102,241,0.3)' },
          '50%': { opacity: '0.8', boxShadow: '0 0 30px rgba(99,102,241,0.5)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        gradientShift: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        }
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'glow-indigo': '0 0 30px rgba(99,102,241,0.25)',
        'glow-cyan': '0 0 30px rgba(6,182,214,0.25)',
        'glow-critical': '0 0 20px rgba(239,68,68,0.4)',
        'glass': '0 8px 32px rgba(0,0,0,0.2)',
      }
    },
  },
  plugins: [],
}
