/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Mirrors src/constants/theme.ts so class names match the app theme.
        brand: {
          DEFAULT: '#208AEF',
          dark: '#3C9BF2',
        },
        ink: {
          DEFAULT: '#0B0B0C',
          muted: '#60646C',
          dim: '#B0B4BA',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F0F0F3',
          sunken: '#E0E1E6',
          night: '#17181A',
          nightMuted: '#212225',
        },
        line: '#E5E7EB',
        ok: '#16A34A',
        bad: '#DC2626',
        warn: '#D97706',
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.10)',
        lift: '0 8px 24px rgba(16, 24, 40, 0.12)',
      },
    },
  },
  darkMode: 'class',
};
