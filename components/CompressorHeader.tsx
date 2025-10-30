"use client";

import { Sparkles, Menu } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function CompressorHeader() {
  const navLinks = [
    {
      href: "#features",
      label: "Features",
      color: "hover:text-blue-600 dark:hover:text-blue-400",
    },
    {
      href: "#how-it-works",
      label: "How It Works",
      color: "hover:text-purple-600 dark:hover:text-purple-400",
    },
    {
      href: "#faq",
      label: "FAQ",
      color: "hover:text-pink-600 dark:hover:text-pink-400",
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/60 dark:border-slate-800/60 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/80 dark:supports-[backdrop-filter]:bg-slate-950/80 shadow-sm">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 dark:from-blue-500/10 dark:via-purple-500/10 dark:to-pink-500/10 pointer-events-none" />

      <div className="container mx-auto px-4 relative">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 dark:from-blue-500 dark:to-purple-500 flex items-center justify-center shadow-lg shadow-blue-500/25 dark:shadow-blue-500/50 group-hover:shadow-xl group-hover:shadow-blue-500/30 dark:group-hover:shadow-blue-500/60 transition-all group-hover:scale-110">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent group-hover:from-blue-600 group-hover:to-purple-600 dark:group-hover:from-blue-400 dark:group-hover:to-purple-400 transition-all">
              ImageCompressor
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <div className="flex items-center gap-6 text-sm font-medium">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  scroll={true}
                  className={cn(
                    "text-slate-600 dark:text-slate-400 transition-colors relative group",
                    link.color
                  )}
                >
                  {link.label}
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 group-hover:w-full transition-all duration-300" />
                </Link>
              ))}
            </div>

            <div className="h-4 w-px bg-gradient-to-b from-slate-300 to-slate-200 dark:from-slate-700 dark:to-slate-800" />

            <ThemeToggle />
          </nav>

          {/* Mobile Navigation */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />

            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-600 dark:hover:text-blue-400"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[280px] sm:w-[350px] bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-slate-200 dark:border-slate-800"
              >
                {/* Mobile menu header */}
                <div className="flex items-center gap-2 mb-8 pb-6 border-b border-slate-200 dark:border-slate-800">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 dark:from-blue-500 dark:to-purple-500 flex items-center justify-center shadow-lg">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <span className="font-bold text-lg bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
                    Menu
                  </span>
                </div>

                {/* Mobile navigation links */}
                <nav className="flex flex-col gap-2">
                  {navLinks.map((link, index) => (
                    <SheetClose asChild key={link.href}>
                      <Link
                        href={link.href}
                        scroll={true}
                        className={cn(
                          "text-lg font-medium text-slate-700 dark:text-slate-300 p-3 rounded-xl transition-all hover:scale-105",
                          index === 0 &&
                            "hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-600 dark:hover:text-blue-400",
                          index === 1 &&
                            "hover:bg-purple-50 dark:hover:bg-purple-950 hover:text-purple-600 dark:hover:text-purple-400",
                          index === 2 &&
                            "hover:bg-pink-50 dark:hover:bg-pink-950 hover:text-pink-600 dark:hover:text-pink-400"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "w-1 h-8 rounded-full",
                              index === 0 &&
                                "bg-gradient-to-b from-blue-500 to-blue-600",
                              index === 1 &&
                                "bg-gradient-to-b from-purple-500 to-purple-600",
                              index === 2 &&
                                "bg-gradient-to-b from-pink-500 to-pink-600"
                            )}
                          />
                          {link.label}
                        </div>
                      </Link>
                    </SheetClose>
                  ))}
                </nav>

                {/* Mobile menu footer */}
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950/50 dark:via-purple-950/50 dark:to-pink-950/50 border border-blue-200 dark:border-blue-900">
                    <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
                      Made with <span className="text-pink-500">♥</span> by the{" "}
                      <a
                        href="https://imagecompressor.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium underline underline-offset-2 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        ImageCompressor
                      </a>{" "}
                      team
                    </p>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
