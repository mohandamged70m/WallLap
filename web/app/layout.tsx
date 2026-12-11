import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const description =
  "Compare two Formula 1 drivers' fastest valid laps and see where the gap changes.";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: "F1 Lap Duel",
    template: "%s | F1 Lap Duel",
  },
  description,
  openGraph: {
    title: "F1 Lap Duel",
    description,
    siteName: "F1 Lap Duel",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "F1 Lap Duel",
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
