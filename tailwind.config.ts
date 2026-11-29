import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Mukta"', 'sans-serif'],
      },
      colors: {
        bg: {
          top: '#0B3B3A',
          bottom: '#06201F',
        },
        screen: '#FFF7E8',
        teal: {
          DEFAULT: '#0B5D57',
          dark: '#074A46',
        },
        marigold: {
          DEFAULT: '#F59E0B',
          soft: '#FEF0C7',
        },
        success: {
          DEFAULT: '#16A34A',
          bg: '#DDF3E4',
        },
        alert: {
          DEFAULT: '#EA580C',
          bg: '#FDE3D8',
        },
        chip: {
          grey: '#E8E5DF',
        },
        ink: {
          DEFAULT: '#1F1B16',
          muted: '#6B6358',
        },
      },
      borderRadius: {
        panel: '32px',
        phone: '44px',
        card: '28px',
      },
    },
  },
  plugins: [],
} satisfies Config;
