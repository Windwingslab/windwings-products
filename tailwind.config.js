/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'ploy-bg': '#F4F4F4',
        'ploy-card': '#FFFFFF',
        'ploy-text': '#212121',
        'ploy-muted': '#555555',
        'ploy-border': '#E3E3E3',
        'ploy-pink': '#FFB8FC',
        'ploy-ink-pink': '#9A0103',
        'ploy-blue': '#C3DBFF',
        'ploy-blue-light': '#E7F1FF',
        'ploy-ink-blue': '#0A0D27',
        'ploy-data-blue': '#5B8DEF',
        'ploy-green': '#D1F48C',
        'ploy-green-bright': '#D1F864',
        'ploy-ink-green': '#273416',
        'ploy-data-green': '#7CB518',
        'ploy-yellow': '#FFFA64',
        'ploy-yellow-warm': '#F4EF4C',
        'ploy-ink-yellow': '#441F16',
        // Legacy aliases mapped gracefully to Ploy tokens so no component breaks
        ink: '#F4F4F4',
        raise: '#FFFFFF',
        text: '#212121',
        muted: '#555555',
        brand: '#18181b',
        'brand-hover': '#383838',
        deep: '#FFFCE0',
        steel: '#5B8DEF',
      },
      fontFamily: {
        heading: [
          '"Plus Jakarta Sans"',
          '"Noto Sans SC"',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          '"Hiragino Sans GB"',
          'sans-serif',
        ],
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans SC"',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          '"Hiragino Sans GB"',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      maxWidth: {
        shell: '1400px',
      },
      screens: {
        editorial: '960px',
      },
    },
  },
  plugins: [],
};
