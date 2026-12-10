import type { Metadata, Viewport } from "next";
import { Caveat, Fraunces, Geist } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-sans-body", subsets: ["latin"] });
const display = Fraunces({ variable: "--font-display", subsets: ["latin"], style: ["normal", "italic"] });
const hand = Caveat({ variable: "--font-hand", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Santa Clown · The North Pole's least qualified psychologist",
  description: "A cheeky Santa clown who reads your mind, tells terrible jokes and runs entirely in your browser.",
};

export const viewport: Viewport = {
  themeColor: "#160a10",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
