/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0B0F17',
        surface: '#111726',
        'surface-hover': '#172033',
        'surface-card': '#131B2E',
        border: '#1F293D',
        'border-light': '#2D3B55',
        profit: {
          DEFAULT: '#10B981',
          light: '#34D399',
          dark: '#059669',
          bg: 'rgba(16, 185, 129, 0.12)'
        },
        loss: {
          DEFAULT: '#EF4444',
          light: '#F87171',
          dark: '#DC2626',
          bg: 'rgba(239, 68, 68, 0.12)'
        },
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          accent: '#8B5CF6',
        },
        turbo: {
          DEFAULT: '#00E5FF',     // Vivid Turbo Blue / Electric Cyan
          electric: '#00B4D8',
          deep: '#0077B6',
          neon: '#38BDF8',
          glow: 'rgba(0, 229, 255, 0.25)',
          dark: '#0369A1',
          bg: 'rgba(0, 229, 255, 0.08)'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    },
  },
  plugins: [],
}
