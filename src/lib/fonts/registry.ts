import { Inter } from "next/font/google";

// Takaful UK uses one typeface: Inter (see DESIGN.md). Mono text uses the system stack set in globals.css.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const fontVars = inter.variable;
