import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#eb662b",
          hover: "#d4551d",
          light: "#fff2ea",
        },
        navy: {
          DEFAULT: "#0b1026",
          soft: "#151c3d",
          border: "#252e54",
        },
        peach: "#fff2ea",
        lavender: "#f2f0fa",
        muted: "#979797",
      },
      fontFamily: {
        sans: ["var(--font-public-sans)", "Public Sans", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 40px rgba(5, 7, 60, 0.06)",
        search: "0 14px 40px rgba(11, 16, 38, 0.09)",
        pill: "0 8px 24px rgba(235, 102, 43, 0.28)",
      },
      borderRadius: {
        card: "16px",
      },
    },
  },
  plugins: [],
};

export default config;
