/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { colors: { accent: { DEFAULT: '#0B3D91', dark: '#082B66' }, sk: { red: '#CE1126', gold: '#F4B400' } } } },
  plugins: [],
};
