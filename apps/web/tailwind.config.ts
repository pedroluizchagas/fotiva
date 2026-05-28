import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#E87722',
          50: '#FFF4EC',
          100: '#FFE5D2',
          200: '#FFC79E',
          300: '#FFA66A',
          400: '#FF8C3D',
          500: '#E87722',
          600: '#C85A00',
          700: '#9B4500',
          800: '#6E3000',
          900: '#3A1800',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [forms],
};

export default config;
