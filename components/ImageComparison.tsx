"use client";

import { useState } from "react";
import { formatBytes } from "@/lib/utils";
import { ZoomIn, ZoomOut, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ImageComparisonProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  original: {
    url: string;
    size: number;
    name: string;
  };
  compressed: {
    url: string;
    size: number;
  };
  onDownload?: () => void;
}

export function ImageComparison({
  open,
  onOpenChange,
  original,
  compressed,
  onDownload,
}: ImageComparisonProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [zoom, setZoom] = useState(100);

  const savings = ((1 - compressed.size / original.size) * 100).toFixed(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] p-0">
        <div className="flex flex-col h-full">
          <DialogHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <DialogTitle>Image Comparison - {original.name}</DialogTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setZoom(Math.max(50, zoom - 25))}
                  disabled={zoom <= 50}
                >
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <span className="text-sm font-normal text-muted-foreground w-16 text-center">
                  {zoom}%
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setZoom(Math.min(200, zoom + 25))}
                  disabled={zoom >= 200}
                >
                  <ZoomIn className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* Comparison Container */}
          <div className="flex-1 overflow-auto p-6 pt-0">
            <div
              className="relative w-full aspect-video bg-muted rounded-xl overflow-hidden"
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: "top center",
              }}
            >
              {/* Original Image */}
              <div className="absolute inset-0">
                <img
                  src={original.url}
                  alt="Original"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>

              {/* Compressed Image with Clip Path */}
              <div
                className="absolute inset-0 transition-all duration-75"
                style={{
                  clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`,
                }}
              >
                <img
                  src={compressed.url}
                  alt="Compressed"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>

              {/* Slider Handle */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg cursor-ew-resize z-10"
                style={{ left: `${sliderPosition}%` }}
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
                  <div className="flex gap-0.5">
                    <div className="w-0.5 h-4 bg-gray-400" />
                    <div className="w-0.5 h-4 bg-gray-400" />
                  </div>
                </div>
              </div>

              {/* Labels */}
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg text-white text-xs font-medium">
                Original
              </div>
              <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg text-white text-xs font-medium">
                Compressed
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="p-6 pt-4 border-t space-y-4">
            {/* Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Drag to compare</span>
                <span>{sliderPosition}%</span>
              </div>
              <Slider
                value={[sliderPosition]}
                onValueChange={([value]) => setSliderPosition(value)}
                min={0}
                max={100}
                step={1}
                className="cursor-grab active:cursor-grabbing"
              />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  Original Size
                </p>
                <p className="text-sm font-semibold">
                  {formatBytes(original.size)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  Compressed Size
                </p>
                <p className="text-sm font-semibold text-green-600">
                  {formatBytes(compressed.size)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Savings</p>
                <p className="text-sm font-semibold text-green-600">
                  {savings}% smaller
                </p>
              </div>
            </div>

            {/* Actions */}
            {onDownload && (
              <Button onClick={onDownload} className="w-full gap-2">
                <Download className="w-4 h-4" />
                Download Compressed Image
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
