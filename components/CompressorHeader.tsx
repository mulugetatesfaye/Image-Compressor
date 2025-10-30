'use client';

import { Sparkles } from 'lucide-react';
import { Button } from './ui/button';

export function CompressorHeader() {
  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          <span className="font-bold text-xl">ImageCompressor</span>
        </div>
        
        <nav className="hidden md:flex items-center gap-8">
          <a 
            href="#features" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition"
          >
            Features
          </a>
          <a 
            href="#how-it-works" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition"
          >
            How It Works
          </a>
          <a 
            href="#faq" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition"
          >
            FAQ
          </a>
        </nav>

        <Button variant="ghost" size="sm" asChild>
          <a href="https://github.com">GitHub</a>
        </Button>
      </div>
    </header>
  );
}