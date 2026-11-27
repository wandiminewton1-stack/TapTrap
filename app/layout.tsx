 import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TapTrap · Link & SMS Scam Detector",
  description:
    "Verify suspicious SMS messages, mobile-money prompts, and links before you click",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#eaf4fc] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}