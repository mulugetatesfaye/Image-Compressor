import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "@/components/theme-provider";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://imagecompressor.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Free Online Image Compressor | Compress JPG, PNG, WebP, AVIF",
    template: "%s | ImageCompressor",
  },
  description:
    "Professional image compressor to reduce JPG, PNG, WebP, and AVIF file sizes by up to 90% without losing quality. Fast, free, and works offline.",
  keywords: [
    "image compressor",
    "compress jpg",
    "compress png",
    "webp converter",
    "avif converter",
    "reduce image size",
    "image optimizer",
    "optimize images for web",
    "compress images online",
    "free image compressor",
    "lossless image compression",
    "batch image compressor",
  ],
  authors: [{ name: "ImageCompressor Team" }],
  creator: "ImageCompressor",
  publisher: "ImageCompressor",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "ImageCompressor",
    title: "Free Online Image Compressor | Reduce Image Size Instantly",
    description:
      "Compress and optimize images without quality loss. Supports JPG, PNG, WebP, AVIF. Fast, secure, and works in your browser.",
    images: [
      {
        url: `${siteUrl}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "ImageCompressor - Free Online Image Compression Tool",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Online Image Compressor",
    description:
      "Compress JPG, PNG, WebP, AVIF images instantly. Reduce file size by up to 90%.",
    images: [`${siteUrl}/og-image.jpg`],
    creator: "@imagecompressor",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    other: {
      "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION || "",
    },
  },
  alternates: {
    canonical: siteUrl,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="icon" href="/favicon.ico" sizes="any" />
          <link rel="icon" href="/icon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <link rel="manifest" href="/manifest.json" />
        </head>
        <body className="antialiased">
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
          <Analytics />
          <SpeedInsights />
        </body>
      </html>
    </ClerkProvider>
  );
}
