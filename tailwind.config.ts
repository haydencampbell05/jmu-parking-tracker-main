import type { Config } from "tailwindcss";

const config: Config = {
  // Always light, like JMU's own pages: "class" mode only turns dark styles on
  // if a "dark" class is added, which this site never does.
  darkMode: "class",
  // `relative: true` resolves these globs against this file, not process.cwd(),
  // so styles still build when `next dev` is launched from another directory.
  content: {
    relative: true,
    files: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  },
  theme: {
    extend: {
      colors: {
        jmu: {
          purple: "#450084",
          purpledark: "#2d0057",
          gold: "#cbb677",
          sand: "#ddd5b5",
        },
      },
      fontFamily: {
        slab: ["Arvo", "Rockwell", "Georgia", "serif"],
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Inter",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
