import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#7D1010',
          dark: '#5C0B0B',
          light: '#9B1B1B',
          soft: '#F5E9E9',
        },
        espresso: {
          DEFAULT: '#1C1110',
          deep: '#140B0A',
          soft: '#2A1A18',
        },
        ivory: {
          DEFAULT: '#FAF7F4',
          warm: '#F5EFE9',
        },
        stone: {
          linen: '#EFE8E1',
          border: '#DDD4CB',
          muted: '#7B6F66',
        },
        gold: {
          DEFAULT: '#B89B72',
          soft: '#C9B18B',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        nepali: ['var(--font-nepali)', 'Noto Serif Devanagari', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
