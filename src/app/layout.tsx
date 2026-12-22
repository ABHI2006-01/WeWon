import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/motion/motion-provider";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-lora",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://wewon.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "WeWon — Anonymous Peer-to-Peer Problem-Solving",
    template: "%s — WeWon",
  },
  description:
    "Share what is weighing on you, pair up anonymously in a private room, turn struggles into small checklist steps, and celebrate when you both win.",
  applicationName: "WeWon",
  openGraph: {
    type: "website",
    siteName: "WeWon",
    title: "WeWon — You don't have to carry it alone.",
    description:
      "Anonymous, asynchronous peer-to-peer problem-solving. Break personal struggles into small steps and celebrate shared wins.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "WeWon — Anonymous Peer-to-Peer Problem-Solving",
    description:
      "Pair up anonymously in a private 1-on-1 room, work through doable steps together, and celebrate when you both win.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${lora.variable} ${plusJakartaSans.variable}`}
    >
      <body className="min-h-screen bg-warm-paper text-charcoal font-sans antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
