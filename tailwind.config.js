import preset from './tailwind.preset.js'
export default {
  presets: [preset],
  content: ['./index.html', './app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
}
