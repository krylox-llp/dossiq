import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { siteUrl } from "./siteUrl";
import { socialMetadata } from "./socialMetadata";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION =
  "AI drafts sections of every CTD module, reviews the dossier for gaps against ICH and country guidelines, and compiles it in the format each region expects.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "Dossiq", template: "%s · Dossiq" },
  description: DESCRIPTION,
  applicationName: "Dossiq",
  ...socialMetadata({ title: "Dossiq", description: DESCRIPTION, path: "/" }),
  alternates: undefined, // a canonical link is per page, set by public pages only
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
