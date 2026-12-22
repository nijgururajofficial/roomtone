import type { Metadata } from "next";
import { Newsreader, Outfit } from "next/font/google";
import "@/components/landing/landing.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

export const metadata: Metadata = {
  title: "Roomtone · Your day, in a softer key",
  description:
    "Roomtone holds your guitar practice, deep work, reading, journal, and plans in one calm place, and the room itself changes as your day does.",
};

export default function WelcomeLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${newsreader.variable} ${outfit.variable}`}>{children}</div>;
}
