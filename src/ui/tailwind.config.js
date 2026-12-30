/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FCFCFD',
        rail: '#F8F9FB',
        surface: '#FFFFFF',
        'on-surface': '#18181B',
        'on-surface-variant': '#52525B',
        'surface-mist': '#F4F5F7',
        outline: '#ECEEF2',
        'outline-hover': '#D4D8E0',
        'primary-hover': '#143A66',
        'primary-container': '#EFF4FA',
        success: '#059669',
        'success-container': '#ECFDF5',
        'on-success-container': '#047857',
        warning: '#B45309',
        'warning-container': '#FEF3C7',
        'on-warning-container': '#92400E',
        error: '#DC2626',
        'error-container': '#FEF2F2',
        'on-error-container': '#B91C1C',
        indigo: '#4338CA',
        'indigo-container': '#EEF2FF',
        'on-indigo-container': '#3730A3',

        background: 'rgb(var(--tw-background) / <alpha-value>)',
        foreground: 'rgb(var(--tw-foreground) / <alpha-value>)',
        card: {
          DEFAULT: 'rgb(var(--tw-card) / <alpha-value>)',
          foreground: 'rgb(var(--tw-card-foreground) / <alpha-value>)',
        },
        border: 'rgb(var(--tw-border) / <alpha-value>)',
        input: 'rgb(var(--tw-input) / <alpha-value>)',
        ring: 'rgb(var(--tw-ring) / <alpha-value>)',
        primary: {
          DEFAULT: 'rgb(var(--tw-primary) / <alpha-value>)',
          foreground: 'rgb(var(--tw-primary-foreground) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--tw-secondary) / <alpha-value>)',
          foreground: 'rgb(var(--tw-secondary-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--tw-accent) / <alpha-value>)',
          foreground: 'rgb(var(--tw-accent-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'rgb(var(--tw-destructive) / <alpha-value>)',
          foreground: 'rgb(var(--tw-destructive-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'rgb(var(--tw-muted) / <alpha-value>)',
          foreground: 'rgb(var(--tw-muted-foreground) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Arabic', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
