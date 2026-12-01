 import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://taptrap.vercel.app"),
  title: {
    default: "TapTrap · Link & SMS Scam Detector",
    template: "%s | TapTrap",
  },
  description:
    "Verify suspicious SMS messages, mobile-money prompts, and links before you click",
  keywords: [
    "TapTrap",
    "SMS scam detector",
    "link scanner",
    "phishing link checker",
    "mobile money scam detector",
    "URL safety check",
  ],
  alternates: {
    canonical: "https://taptrap.vercel.app",
  },
  openGraph: {
    title: "TapTrap · Link & SMS Scam Detector",
    description:
      "Verify suspicious SMS messages, mobile-money prompts, and links before you click",
    url: "https://taptrap.vercel.app",
    siteName: "TapTrap",
    type: "website",
  },
  // Optional: If using Search Console HTML tag verification, paste only the `content` string below
  // verification: {
  //   google: "YOUR_GOOGLE_VERIFICATION_CODE",
  // },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#bfe3fd] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}