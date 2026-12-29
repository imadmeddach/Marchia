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
        muted: '#71717A',
        primary: '#1A4B84',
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
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Arabic', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
