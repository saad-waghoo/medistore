import type { Config } from 'tailwindcss';
import containerQueries from '@tailwindcss/container-queries';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // The app's palette carries the landing page's: its near-black ground is the app's ink and its rail,
    // its sky blue is the one action colour (filled, with ink text, as on the landing page).
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      paper: '#F2F4F7',
      surface: '#FFFFFF',
      rule: '#DFE3EA',
      'rule-strong': '#C3CAD5',
      ink: { DEFAULT: '#0A0D14', soft: '#3E4654', faint: '#5E6675' },
      // Sky: 500 is the landing page's action colour (a fill, under ink text); 700 and 800 are for text and focus
      ceil: { 50: '#EEF7FE', 100: '#DBEFFD', 200: '#B6DFFB', 300: '#8ACDFA', 500: '#5AB9FC', 600: '#2A93DD', 700: '#0B67A3', 800: '#0A4C77' },
      // Wristband codes: red = allergy, yellow = caution, amber = restricted (emergency access)
      allergy: { 50: '#FCEDEF', 100: '#F8D5DA', 600: '#C42032', 700: '#A11A29' },
      caution: { 50: '#FDF7E1', 100: '#FBEDB8', 500: '#E8B500', 800: '#6B5300' },
      restricted: { 50: '#FFF5E6', 100: '#FEE6C2', 600: '#B45F06', 700: '#8F4A04' },
      ok: { 50: '#EAF6F0', 600: '#1E7A50', 700: '#17603F' },
      ecg: '#F1D3D8',
      // The landing page's ground: the rail, the sign-in panel and dialog scrims
      night: { DEFAULT: '#0A0D14', 800: '#131824', 700: '#1C2230', line: '#262E3D' },
      // The trace on the sign-in panel and the mark on the current page in the rail
      trace: '#5AB9FC',
    },
    fontFamily: {
      sans: ['"Host Grotesk"', 'system-ui', 'sans-serif'],
      // Only for identifiers read character by character: Rx numbers, MRNs, ICD codes
      mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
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
        // Flat surfaces: a panel is told apart by its 1px ring, not a soft shadow
        card: '0 1px 1px rgba(10,13,20,.04)',
        float: '0 2px 4px rgba(10,13,20,.08), 0 24px 48px -20px rgba(10,13,20,.40)',
        lift: '0 1px 0 #DFE3EA, 0 8px 20px -14px rgba(10,13,20,.30)',
        dialog: '0 24px 64px -16px rgba(10,13,20,.50)',
      },
    },
  },
  plugins: [containerQueries],
} satisfies Config;
