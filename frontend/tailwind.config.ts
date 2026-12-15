import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          primary: 'var(--brand-primary, #1E293B)',
          secondary: 'var(--brand-secondary, #4F46E5)',
          accent: 'var(--brand-accent, #F59E0B)',
          bg: 'var(--brand-bg, #FAF9F6)',
        },
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      boxShadow: {
        soft: '0 1px 3px 0 rgb(15 23 42 / 0.04), 0 1px 2px -1px rgb(15 23 42 / 0.04)',
        card: '0 4px 20px -4px rgb(15 23 42 / 0.06), 0 2px 6px -2px rgb(15 23 42 / 0.03)',
        elevated: '0 16px 40px -12px rgb(15 23 42 / 0.12)',
      },
    },
  },
  plugins: [],
} satisfies Config;
