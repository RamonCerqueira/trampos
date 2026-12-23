// postcss.config.js

module.exports = {
  plugins: {
    '@tailwindcss/postcss': {}, // ✅ novo plugin correto
    autoprefixer: {},
  },
}