import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-manrope)', 'Manrope', 'system-ui', 'sans-serif'],
        headline: ['var(--font-manrope)', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-roboto-mono)', 'Roboto Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Stitch Material 3 dark palette
        primary: '#bac3ff',
        'primary-container': '#4361ee',
        'primary-fixed': '#dee1ff',
        'primary-fixed-dim': '#bac3ff',
        'on-primary': '#00218d',
        'on-primary-container': '#f4f2ff',
        'on-primary-fixed': '#001159',
        'on-primary-fixed-variant': '#0031c4',
        'inverse-primary': '#2e4edc',

        secondary: '#b9c8de',
        'secondary-container': '#39485a',
        'secondary-fixed': '#d4e4fa',
        'secondary-fixed-dim': '#b9c8de',
        'on-secondary': '#233143',
        'on-secondary-container': '#a7b6cc',
        'on-secondary-fixed': '#0d1c2d',
        'on-secondary-fixed-variant': '#39485a',

        tertiary: '#4edea3',
        'tertiary-container': '#007f57',
        'tertiary-fixed': '#6ffbbe',
        'tertiary-fixed-dim': '#4edea3',
        'on-tertiary': '#003824',
        'on-tertiary-container': '#ccffe2',
        'on-tertiary-fixed': '#002113',
        'on-tertiary-fixed-variant': '#005236',

        error: '#ffb4ab',
        'error-container': '#93000a',
        'on-error': '#690005',
        'on-error-container': '#ffdad6',

        warning: '#ffb950',
        'warning-container': '#7a4f00',
        'on-warning': '#3d2700',
        'on-warning-container': '#ffddb5',

        surface: '#111319',
        'surface-dim': '#111319',
        'surface-bright': '#373940',
        'surface-container-lowest': '#0c0e14',
        'surface-container-low': '#191b22',
        'surface-container': '#1e1f26',
        'surface-container-high': '#282a30',
        'surface-container-highest': '#33343b',
        'surface-variant': '#33343b',
        'surface-tint': '#bac3ff',

        'on-surface': '#e2e2eb',
        'on-surface-variant': '#c4c5d7',
        'on-background': '#e2e2eb',
        background: '#111319',
        'inverse-surface': '#e2e2eb',
        'inverse-on-surface': '#2e3037',

        outline: '#8e8fa1',
        'outline-variant': '#444655',
      },
      spacing: {
        0: '0',
        1: '0.25rem',
        2: '0.5rem',
        3: '0.75rem',
        4: '1rem',
        6: '1.5rem',
        8: '2rem',
        12: '3rem',
        16: '4rem',
      },
      borderRadius: {
        xs: '0.125rem',
        sm: '0.25rem',
        DEFAULT: '0.25rem',
        md: '0.5rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
      boxShadow: {
        // Ambient tinted shadows per DESIGN.md §4
        ambient: '0 10px 40px -5px rgba(226, 226, 235, 0.06)',
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.2)',
        sm: '0 1px 3px 0 rgba(0, 0, 0, 0.25)',
        DEFAULT: '0 4px 12px -2px rgba(0, 0, 0, 0.3)',
        md: '0 4px 16px -4px rgba(0, 0, 0, 0.35)',
        lg: '0 10px 40px -5px rgba(0, 0, 0, 0.4)',
      },
    },
  },
  plugins: [],
};

export default config;
