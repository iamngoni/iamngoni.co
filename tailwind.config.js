//
//  iamngoni.dev
//  tailwind.config.js
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Paper, graphite and one light blue. `edge` is the space beside the content, see global.css. */

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./app/**/*.{js,ts,jsx,tsx}"],
  theme: {
    screens: { sm: "600px", lg: "900px", xl: "1200px" },
    colors: {
      transparent: "transparent",
      current: "currentColor",
      paper: "#f8f8f6",
      ink: "#26262a",
      soft: "#55565d",
      faint: "#a3a4aa",
      sky: "#3a92dc",
      deep: "#1b6bb0",
    },
    fontFamily: {
      sans: ['"Familjen Grotesk"', '"Familjen Fallback"', "system-ui", "sans-serif"],
      mono: ['"Site Mono"', "ui-monospace", "Menlo", "monospace"],
    },
    extend: {
      spacing: { edge: "var(--edge)" },
      maxWidth: { page: "1168px" },
    },
  },
  plugins: [],
};
