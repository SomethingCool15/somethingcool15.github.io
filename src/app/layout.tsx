import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Pixelify_Sans } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// the pixel font Your Ninja Chapter ships, used by the Shinobi card
const pixel = Pixelify_Sans({ variable: "--font-pixel", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Gustavo Tomazelli · SDET",
  description:
    "Gustavo Tomazelli is a Software Development Engineer in Test at Valstro: Playwright frameworks, CI that stays green, and bugs found before users find them.",
  openGraph: {
    title: "Gustavo Tomazelli · SDET",
    description: "Playwright frameworks, CI that stays green, and bugs found before users find them.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0d0e0c", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the inline script below adds the "js" class before React hydrates.
    // It only applies to <html>'s own attributes, not to anything inside it.
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable} ${pixel.variable}`} suppressHydrationWarning>
      <head>
        {/* lets CSS know JS is available, before first paint (for reveal animations) */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
