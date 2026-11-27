 import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TapTrap · Link & SMS Scam Detector",
  description: "Link & SMS Scam Detector",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-100 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}