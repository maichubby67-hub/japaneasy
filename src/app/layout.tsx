import type { Metadata, Viewport } from "next";
import { L } from "@/constants/labels.vi";
import "./globals.css";

export const metadata: Metadata = {
  title: L.appName,
  robots: { index: false, follow: false },
  other: {
    "claude:search":
      "Clickable prototype of a private Japanese-class LMS in a cute pastel sticker style. Students see course progress, homework with instant grading, vocabulary flashcards and an in-class quiz; the teacher sees a roster and a projector-friendly quiz console. Sample data for one beginner lesson.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the page reach the screen edges; the safe-area utility pads around the notch.
  viewportFit: "cover",
};

const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700&family=M+PLUS+Rounded+1c:wght@400;700&family=Mali:wght@500;700&family=Mochiy+Pop+One&family=Playfair+Display:ital,wght@1,600&family=Quicksand:wght@400;500;600;700&family=Zen+Maru+Gothic:wght@400;500;700&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          rel="stylesheet"
          href={FONTS_URL}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
