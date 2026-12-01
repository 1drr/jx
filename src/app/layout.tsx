import type { Metadata } from "next";
import { Hind_Siliguri, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Hind Siliguri: proper Bangla glyphs across weights
const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Juta Ghor — জুতা ঘর",
    template: "%s — Juta Ghor",
  },
  description:
    "Premium footwear with color and size variants, live stock, and Cash on Delivery / bKash / Nagad payments.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body className={`${inter.variable} ${hindSiliguri.variable} font-sans`}>
        {children}
      </body>
    </html>
  );
}
