import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SpinFall",
  description: "A browser-based survival roguelike defense game.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
