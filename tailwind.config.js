/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--ink)',
        brand: 'var(--brand)',
        'brand-hover': 'var(--brand-hover)',
        'brand-on-light': 'var(--brand-on-light)',
        deep: 'var(--deep)',
        raise: 'var(--raise)',
        text: 'var(--text)',
        muted: 'var(--muted)',
        steel: 'var(--steel)',
        'mid-warm': 'var(--mid-warm)',
        'mid-cool': 'var(--mid-cool)',
      },
      fontFamily: {
        sans: [
          'Geist',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          '"Noto Sans CJK SC"',
          'sans-serif',
        ],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      maxWidth: {
        grid: '1400px',
      },
      screens: {
        editorial: '900px',
      },
    },
  },
  plugins: [],
};
