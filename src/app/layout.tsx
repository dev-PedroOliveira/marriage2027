import type { Metadata } from "next";
import {
  Antic_Didone,
  Cormorant_Garamond,
  Pinyon_Script,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const didone = Antic_Didone({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-didone",
  display: "swap",
});

const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pinyon",
  display: "swap",
});

const TITLE = "Luiza & Pedro — 09.08.2027";
const DESCRIPTION = "Nosso último Réveillon como noivos. Rumo ao nosso ano.";

export const metadata: Metadata = {
  metadataBase: new URL("https://lupemarriage.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  // A imagem vem de opengraph-image.jpg
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "pt_BR",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${plusJakartaSans.variable} ${didone.variable} ${pinyon.variable}`}
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
