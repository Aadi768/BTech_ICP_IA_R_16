/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        console: {
          base: '#0F172A',
          surface: '#1E293B',
          border: '#334155',
          ok: '#22C55E',
          warn: '#F59E0B',
          danger: '#EF4444',
          info: '#3B82F6',
          primary: '#6366F1',
          text: '#E2E8F0',
          muted: '#94A3B8',
        },
      },
    },
  },
  plugins: [],
};
