"use client";

import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

type AdSize =
  | "leaderboard" // 728x90
  | "billboard" // 970x250
  | "medium-rectangle" // 300x250
  | "large-rectangle" // 336x280
  | "mobile-banner" // 320x100
  | "half-page" // 300x600
  | "skyscraper" // 160x600
  | "wide-skyscraper"; // 120x600

interface GoogleAdProps {
  slot: string;
  size: AdSize;
  className?: string;
}

interface AdDimensions {
  width: number;
  height: number;
  mobileWidth?: number;
  mobileHeight?: number;
}

const adSizes: Record<AdSize, AdDimensions> = {
  leaderboard: { width: 728, height: 90, mobileWidth: 320, mobileHeight: 100 },
  billboard: { width: 970, height: 250, mobileWidth: 320, mobileHeight: 100 },
  "medium-rectangle": { width: 300, height: 250 },
  "large-rectangle": { width: 336, height: 280 },
  "mobile-banner": { width: 320, height: 100 },
  "half-page": { width: 300, height: 600 },
  skyscraper: { width: 160, height: 600 },
  "wide-skyscraper": { width: 120, height: 600 },
};

const mockAdContent: Record<
  AdSize,
  { title: string; description: string; cta: string; logo: string }
> = {
  leaderboard: {
    title: "Professional Image Tools",
    description: "Advanced photo editing software. Try free for 30 days.",
    cta: "Learn More",
    logo: "🎨",
  },
  billboard: {
    title: "Cloud Storage for Creatives",
    description:
      "Store unlimited photos & videos. Enterprise-grade security. Start with 50GB free.",
    cta: "Get Started",
    logo: "☁️",
  },
  "medium-rectangle": {
    title: "Photography Course",
    description: "Master photo editing in 30 days. Join 50,000+ students.",
    cta: "Enroll Now",
    logo: "📸",
  },
  "large-rectangle": {
    title: "Stock Photos Unlimited",
    description: "Download millions of royalty-free images. $9.99/month",
    cta: "Start Free Trial",
    logo: "🖼️",
  },
  "mobile-banner": {
    title: "Pro Photo Editor",
    description: "Edit on the go",
    cta: "Download",
    logo: "✨",
  },
  "half-page": {
    title: "AI Image Enhancement",
    description:
      "Automatically enhance your photos with AI. Upscale, denoise, and restore old photos.",
    cta: "Try It Free",
    logo: "🤖",
  },
  skyscraper: {
    title: "Premium Templates",
    description: "Professional design templates for all your needs.",
    cta: "Browse",
    logo: "📐",
  },
  "wide-skyscraper": {
    title: "Design Tools",
    description: "Create stunning visuals in minutes.",
    cta: "Start",
    logo: "🎯",
  },
};

export function GoogleAd({ slot, size, className }: GoogleAdProps) {
  const dimensions = adSizes[size];
  const content = mockAdContent[size];
  const isWideAd = size === "leaderboard" || size === "billboard";
  const isVerticalAd =
    size === "skyscraper" || size === "wide-skyscraper" || size === "half-page";

  // Get the minimum height (use mobile height if available, otherwise desktop height)
  const minHeight = dimensions.mobileHeight || dimensions.height;

  return (
    <div
      className={cn("mx-auto my-6 flex items-center justify-center", className)}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm",
          size === "leaderboard" && "max-w-[728px] w-full",
          size === "billboard" && "max-w-[970px] w-full",
          (size === "medium-rectangle" || size === "large-rectangle") &&
            "w-full max-w-[336px]",
          size === "mobile-banner" && "max-w-[320px] w-full",
          size === "half-page" && "w-full max-w-[300px]",
          size === "skyscraper" && "w-[160px]",
          size === "wide-skyscraper" && "w-[120px]"
        )}
        style={{
          minHeight: `${minHeight}px`,
        }}
      >
        {/* Ad Label */}
        <div className="absolute top-1 right-1 z-10">
          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-600 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
            Ad
          </span>
        </div>

        {/* Ad Content */}
        <div
          className={cn(
            "p-4 h-full flex",
            isWideAd && "flex-row items-center gap-4",
            isVerticalAd && "flex-col items-center gap-3 text-center",
            !isWideAd && !isVerticalAd && "flex-col items-start gap-3"
          )}
        >
          {/* Logo/Icon */}
          <div
            className={cn(
              "flex-shrink-0 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center shadow-md",
              isWideAd && "w-16 h-16",
              isVerticalAd && "w-12 h-12",
              !isWideAd && !isVerticalAd && "w-12 h-12"
            )}
          >
            <span className={cn("text-2xl", isVerticalAd && "text-xl")}>
              {content.logo}
            </span>
          </div>

          {/* Text Content */}
          <div className={cn("flex-1 min-w-0", isVerticalAd && "flex-initial")}>
            <h3
              className={cn(
                "font-semibold text-slate-900 dark:text-slate-100 mb-1",
                isWideAd && "text-base",
                isVerticalAd && "text-xs",
                !isWideAd && !isVerticalAd && "text-sm"
              )}
            >
              {content.title}
            </h3>
            <p
              className={cn(
                "text-slate-600 dark:text-slate-400 line-clamp-3",
                isWideAd && "text-sm",
                isVerticalAd && "text-[10px]",
                !isWideAd && !isVerticalAd && "text-xs"
              )}
            >
              {content.description}
            </p>
          </div>

          {/* CTA Button */}
          <div
            className={cn(
              "flex-shrink-0",
              !isWideAd && !isVerticalAd && "w-full"
            )}
          >
            <button
              className={cn(
                "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white font-medium transition-colors shadow-sm",
                isWideAd && "text-sm",
                isVerticalAd && "text-[10px] px-3 py-1.5 w-full",
                !isWideAd && !isVerticalAd && "text-xs w-full"
              )}
            >
              {content.cta}
              <ExternalLink
                className={cn("w-3 h-3", isVerticalAd && "w-2 h-2")}
              />
            </button>
          </div>
        </div>

        {/* Shimmer effect to look more realistic */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-shimmer pointer-events-none" />
      </div>
    </div>
  );
}
