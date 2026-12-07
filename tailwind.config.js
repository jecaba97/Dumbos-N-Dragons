/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: '#FAFAFA',
          pure: '#FFFFFF',
          muted: '#F3F3F3',
        },
        ink: {
          DEFAULT: '#111111',
          pure: '#000000',
          secondary: '#404040',
          muted: '#737373',
          rule: '#D4D4D4',
        },
        crimson: {
          DEFAULT: '#DC2626',
          dark: '#B91C1C',
          soft: '#FEF2F2',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', 'serif'],
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'Liberation Mono', 'monospace'],
      },
      boxShadow: {
        none: 'none',
        ink: '2px 2px 0px #111111',
        'ink-sm': '1px 1px 0px #111111',
        'ink-red': '2px 2px 0px #DC2626',
      },
    },
  },
  plugins: [],
};
