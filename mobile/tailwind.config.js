/** @type {import('tailwindcss').Config} */
const sharedTokens = require('../shared/theme/tokens.json');

module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "../shared/**/*.{js,jsx,ts,tsx}"
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: sharedTokens.colors,
      borderRadius: sharedTokens.borderRadius,
      spacing: sharedTokens.spacing
    }
  },
  plugins: []
};
