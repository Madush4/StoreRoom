const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: c('bg'), surface: c('surface'), sunken: c('sunken'), line: c('line'),
        ink: c('ink'), muted: c('muted'),
        primary: c('primary'), 'on-primary': c('on-primary'), 'primary-soft': c('primary-soft'),
        warn: c('warn'), 'warn-soft': c('warn-soft'),
        danger: c('danger'), 'on-danger': c('on-danger'), 'danger-soft': c('danger-soft'),
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--shadow) / 0.05), 0 1px 1px rgb(var(--shadow) / 0.03)',
        lift: '0 18px 36px -16px rgb(var(--shadow) / 0.28), 0 3px 8px rgb(var(--shadow) / 0.07)',
        pop: '0 20px 50px -12px rgb(var(--shadow) / 0.35), 0 4px 12px rgb(var(--shadow) / 0.1)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'none' } },
        'pop-in': { from: { opacity: '0', transform: 'translateY(-4px) scale(0.97)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pop-in': 'pop-in 0.16s ease-out both',
      },
      fontFamily: { sans: ['"Instrument Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
