/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0D0E0D',
        rail: '#0D0E0D',
        surface: 'rgba(255, 255, 255, 0.04)',
        'on-surface': '#F4F4F2',
        'on-surface-variant': '#8F9490',
        'surface-mist': 'rgba(255, 255, 255, 0.04)',
        outline: 'rgba(255, 255, 255, 0.09)',
        'outline-hover': '#1B3028',
        'primary-hover': '#254237',
        'primary-container': '#1B3028',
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
