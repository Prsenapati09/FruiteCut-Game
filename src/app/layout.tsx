import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/full-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fruitcut — a tiny slicing arcade",
  description:
    "A minimal 60-second fruit-slicing game. Swipe through fruit, chain combos, pick from five blades and keep your best score on this device.",
};

export const viewport: Viewport = {
  themeColor: "#05110d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
