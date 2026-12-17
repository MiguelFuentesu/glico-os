/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0B0F17',
        surface: '#121826',
        elevated: '#1B2436',
        textPrimary: '#F1F5F9',
        textMuted: '#94A3B8',
        accentPrimary: '#F59E0B',
        accentAction: '#10B981',
        protein: '#38BDF8',
        carbs: '#F59E0B',
        fats: '#C084FC',
        alert: '#FB7185',
        borderSubtle: 'rgba(148, 163, 184, 0.14)',
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      transitionTimingFunction: {
        cockpit: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
