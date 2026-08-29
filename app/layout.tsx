import type { Metadata, Viewport } from "next";
import { Playfair_Display, Oswald, Cormorant_Garamond } from "next/font/google";
import { EVENT } from "@/lib/event";
import "./globals.css";

/* Ethos §04 — three voices. CEREMONIAL / OPERATIONAL / HUMAN. */

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-playfair",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-oswald",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["italic", "normal"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DAY CAMP — Rhino Crest Club",
  description:
    "The rooftop pop-up experience. Saturday, August 29 · 3—9 PM · RiNo, Denver. Guest list only.",
  openGraph: {
    title: "DAY CAMP // RHINO CREST CLUB",
    description: "Come to create. Saturday August 29 · RiNo rooftop.",
    type: "website",
  },
  // PRD §15 — traffic arrives Instagram → link → site
  other: { "theme-color": "#082D20" },
};

export const viewport: Viewport = {
  themeColor: "#082D20",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // Font variables must land on <html>, not <body>: the @theme tokens in
    // globals.css resolve `var(--font-playfair)` at :root, so a body-scoped
    // definition would be invalid there and every family would fall back.
    <html
      lang="en"
      className={`${playfair.variable} ${oswald.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <body className="grain antialiased">
        {children}
        <script
          type="application/ld+json"
          // Instagram/search surfaces get a real event object
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Event",
              name: "Day Camp — Rhino Crest Club",
              startDate: EVENT.isoDate,
              eventAttendanceMode:
                "https://schema.org/OfflineEventAttendanceMode",
              location: {
                "@type": "Place",
                name: "Rooftop Deck",
                address: "3463 Walnut St., Denver, CO",
              },
              organizer: { "@type": "Organization", name: "Rhino Crest Club" },
            }),
          }}
        />
      </body>
    </html>
  );
}
