import type { Config } from "tailwindcss";
const c = (v: string) => `hsl(var(--${v}))`;
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: c("border"), input: c("border"), ring: c("ring"),
        background: c("background"), foreground: c("foreground"),
        primary: { DEFAULT: c("primary"), foreground: c("primary-foreground") },
        muted: { DEFAULT: c("muted"), foreground: c("muted-foreground") },
        destructive: c("destructive"), brand: c("brand"), card: c("background"),
      },
      borderRadius: { lg: "0.5rem", md: "0.375rem" },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
