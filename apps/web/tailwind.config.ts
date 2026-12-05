import type { Config } from 'tailwindcss';
import containerQueries from '@tailwindcss/container-queries';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      // Ward white and ballpoint navy
      paper: '#F5F7FA',
      surface: '#FFFFFF',
      rule: '#D9E0EA',
      'rule-strong': '#B7C3D3',
      ink: { DEFAULT: '#0F2340', soft: '#3D506B', faint: '#6A7A90' },
      // Ceil-blue scrubs
      ceil: { 50: '#EEF3FA', 100: '#DCE6F4', 200: '#B9CCE8', 500: '#4471B8', 600: '#2F5A9E', 700: '#244A85', 800: '#1B3966' },
      // Hospital wristband codes: red = allergy, yellow = caution, purple = restricted
      allergy: { 50: '#FCEDEF', 100: '#F8D5DA', 600: '#C42032', 700: '#A11A29' },
      caution: { 50: '#FDF7E1', 100: '#FBEDB8', 500: '#E8B500', 800: '#6B5300' },
      restricted: { 50: '#F3EEF9', 100: '#E4D9F2', 600: '#6B3FA0', 700: '#56327F' },
      ok: { 50: '#EAF6F0', 600: '#1E7A50', 700: '#17603F' },
      ecg: '#F1D3D8',
      // Night ward: the navy of a bedside monitor, never black
      night: { DEFAULT: '#0F2340', 800: '#16305A', 700: '#1F3D6E', line: '#2B4A7E' },
      // The trace colour on a patient monitor; used only for ECG lines on navy
      trace: '#6EE0AE',
    },
    fontFamily: {
      sans: ['"Atkinson Hyperlegible Next"', 'system-ui', 'sans-serif'],
      mono: ['"Atkinson Hyperlegible Mono"', 'ui-monospace', 'monospace'],
    },
    // A modular scale (1.2, minor third) from a 16px body.
    fontSize: {
      xs: ['0.8125rem', { lineHeight: '1.25rem' }],
      sm: ['0.9375rem', { lineHeight: '1.4rem' }],
      base: ['1rem', { lineHeight: '1.55rem' }],
      lg: ['1.2rem', { lineHeight: '1.7rem' }],
      xl: ['1.44rem', { lineHeight: '1.9rem' }],
      '2xl': ['1.728rem', { lineHeight: '2.15rem' }],
      '3xl': ['2.074rem', { lineHeight: '2.45rem' }],
      '4xl': ['2.488rem', { lineHeight: '2.8rem' }],
      '5xl': ['3.583rem', { lineHeight: '3.8rem' }],
    },
    extend: {
      maxWidth: { prose: '68ch' },
      keyframes: {
        draw: { from: { strokeDashoffset: '1' }, to: { strokeDashoffset: '0' } },
        blip: { '0%,100%': { opacity: '1', transform: 'scale(1)' }, '50%': { opacity: '.35', transform: 'scale(1.8)' } },
        rise: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        draw: 'draw 2.6s cubic-bezier(.4,0,.2,1) forwards',
        blip: 'blip 1.1s ease-in-out infinite',
        rise: 'rise .6s cubic-bezier(.2,.7,.2,1) both',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,35,64,.06), 0 12px 32px -16px rgba(15,35,64,.28)',
        float: '0 2px 4px rgba(15,35,64,.08), 0 28px 56px -20px rgba(15,35,64,.45)',
        lift: '0 1px 0 #D9E0EA, 0 8px 24px -12px rgba(15, 35, 64, 0.25)',
        dialog: '0 24px 64px -16px rgba(15, 35, 64, 0.45)',
      },
    },
  },
  plugins: [containerQueries],
} satisfies Config;
