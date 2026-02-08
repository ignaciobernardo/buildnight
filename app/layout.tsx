import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Platanus",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-full">{children}</body>
    </html>
  );
}
