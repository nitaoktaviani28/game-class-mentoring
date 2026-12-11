/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'] },
      colors: {
        canvas: '#FAFAF7',
        ink: { DEFAULT: '#18181B', soft: '#52525B', mute: '#8A8A93' },
        line: { DEFAULT: '#E8E6E1', strong: '#D6D3CC' },
        brand: { 50: '#EEF4FF', 100: '#DCE8FF', 500: '#1D63ED', 600: '#1752CC', 700: '#1243A8' },
        ok: { 50: '#EEF7F1', 500: '#2E8B57', 700: '#1F6B41' },
        warn: { 50: '#FFF4E8', 500: '#D9822B', 700: '#A35F18' },
        bad: { 50: '#FDEEEE', 500: '#C94A4A', 700: '#9A3030' },
        grape: { 50: '#F4F0FB', 500: '#7B5BC4' },
      },
      boxShadow: { card: '0 1px 2px rgba(24,24,27,.04)', pop: '0 6px 20px -6px rgba(24,24,27,.14)' },
    },
  },
  plugins: [],
}
