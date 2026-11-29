import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "media",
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
        },
      },
      fontFamily: {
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
