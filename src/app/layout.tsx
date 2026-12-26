import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Backdrop } from "@/components/backdrop";
import { HowToPlay } from "@/components/how-to-play";
import { ArcadeTrail } from "@/components/portal/arcade-trail";
import { GameLoader } from "@/components/portal/game-loader";
import "./globals.css";
import "./access.css";
import "./machine.css";
import "./arena.css";
import "./motion.css";
import "./minigames.css";
import "./player.css";
import "./game-loader.css";

const space = localFont({
  src: "../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  weight: "300 700",
  variable: "--font-space",
  display: "swap",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    title: "Stratum Zero",
    description:
      "Descend. Decode. Demonstrate. Play ten timed coding questions and redeem your lives in three mini-games.",
    type: "website",
    siteName: "Stratum Zero",
  },
  twitter: { card: "summary_large_image" },
  title: { default: "Stratum Zero | Coding & Tech Quiz", template: "%s | Stratum Zero" },
  description:
    "Choose your difficulty and test your coding and tech knowledge in 10-question sprints.",
};

export const viewport: Viewport = { themeColor: "#030714", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${space.variable} ${mono.variable}`}>
      <body>
        <Backdrop />
        <GameLoader />
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand" aria-label="Stratum Zero home">
              <Image
                src="/icon.svg"
                alt=""
                width={36}
                height={36}
                loading="eager"
                unoptimized
              />
              Stratum Zero
            </Link>
            <ArcadeTrail />
            <HowToPlay />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
