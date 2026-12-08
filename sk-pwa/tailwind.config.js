/** @type {import('tailwindcss').Config} */
// `accent` follows the signed-in role (see --brand in src/theme.css) so every
// existing bg-accent / text-accent utility picks up the role colour automatically.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { accent: { DEFAULT: 'var(--brand, #0a6e75)', dark: 'var(--brand-strong, #08565b)' }, sk: { red: '#CE1126', gold: '#F4B400' } },
    fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
  } },
  plugins: [],
};
