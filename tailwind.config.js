/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        brand: {
          50: '#EEF6F4',
          100: '#D4E9E4',
          200: '#A9D3C9',
          300: '#75B6A8',
          400: '#459586',
          500: '#237568',
          600: '#165D52',
          700: '#0F4C45',
          800: '#0D3E38',
          900: '#0A2F2B',
        },
        canvas: '#F6F7F6',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 0 0 1px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 4px 12px rgba(15, 23, 42, 0.06), 0 0 0 1px rgba(15, 76, 69, 0.16)',
        drawer: '-12px 0 36px rgba(15, 23, 42, 0.12)',
        float: '0 8px 24px rgba(15, 23, 42, 0.10)',
      },
    },
  },
  plugins: [],
};
