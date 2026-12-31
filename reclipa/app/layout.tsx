import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Reclipa: Long videos in, clips worth posting out",
    template: "%s · Reclipa",
  },
  description:
    "Drop a two-hour video. Reclipa reads the transcript, ranks every moment, and cuts vertical clips worth posting.",
  openGraph: {
    title: "Reclipa: Long videos in, clips worth posting out",
    description:
      "Drop a two-hour video. Reclipa reads the transcript, ranks every moment, and cuts the clips worth posting.",
    images: ["/brand/banner.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-base font-sans text-body" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
