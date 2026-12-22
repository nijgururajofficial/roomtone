import type { Metadata, Viewport } from "next";
import {
  Albert_Sans,
  Archivo,
  Bricolage_Grotesque,
  Figtree,
  Fraunces,
  Fredoka,
  Gloock,
  Hanken_Grotesk,
  JetBrains_Mono,
  Nunito,
  Plus_Jakarta_Sans,
  Space_Mono,
  Unbounded,
  Young_Serif,
} from "next/font/google";
import { AppShell } from "@/components/shell/app-shell";
import { Providers } from "@/components/shell/providers";
import { THEME_BOOT } from "@/components/shell/theme-sync";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500"],
  display: "swap",
});

// Faces for the other themes. They aren't preloaded: a browser only downloads
// the ones the chosen theme actually uses.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"], display: "swap", preload: false });
const youngSerif = Young_Serif({ subsets: ["latin"], variable: "--font-young-serif", weight: "400", display: "swap", preload: false });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap", preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap", preload: false });
const spaceMono = Space_Mono({ subsets: ["latin"], variable: "--font-space-mono", weight: ["400", "700"], display: "swap", preload: false });
const unbounded = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", display: "swap", preload: false });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap", preload: false });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap", preload: false });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap", preload: false });
const gloock = Gloock({ subsets: ["latin"], variable: "--font-gloock", weight: "400", display: "swap", preload: false });
const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert", display: "swap", preload: false });

const fontVars = [
  fraunces,
  jakarta,
  jetbrains,
  archivo,
  youngSerif,
  hanken,
  bricolage,
  spaceMono,
  unbounded,
  figtree,
  fredoka,
  nunito,
  gloock,
  albert,
]
  .map((f) => f.variable)
  .join(" ");

export const metadata: Metadata = {
  title: "Roomtone",
  description: "A softer rhythm for music, code, reading and the rest of life.",
};

export const viewport: Viewport = {
  themeColor: "#fff8ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="cream" suppressHydrationWarning className={fontVars}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
