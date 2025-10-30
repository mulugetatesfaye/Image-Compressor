'use client';

import { COMPRESSION_PRESETS, Preset } from '@/lib/presets';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface PresetSelectorProps {
  onSelect: (preset: Preset) => void;
  currentPreset?: string;
}

export function PresetSelector({ onSelect, currentPreset }: PresetSelectorProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <span>Quick Presets</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Choose a Compression Preset</DialogTitle>
          <DialogDescription>
            Select a preset optimized for your use case, or customize your own settings
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
          {Object.values(COMPRESSION_PRESETS).map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSelect(preset)}
              className={cn(
                'group relative p-4 text-left border-2 rounded-xl transition-all hover:shadow-lg',
                currentPreset === preset.id
                  ? 'border-primary bg-primary/5 shadow-md'
                  : 'border-border hover:border-primary/50'
              )}
            >
              {/* Gradient background */}
              <div className={cn(
                'absolute inset-0 rounded-xl opacity-0 group-hover:opacity-10 transition-opacity bg-gradient-to-br',
                preset.color
              )} />

              {/* Selected indicator */}
              {currentPreset === preset.id && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-primary-foreground" />
                </div>
              )}

              {/* Recommended badge */}
              {preset.recommended && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-primary text-primary-foreground text-xs font-medium rounded-full whitespace-nowrap">
                  {preset.recommended}
                </div>
              )}

              {/* Icon */}
              <div className={cn(
                'w-10 h-10 rounded-lg mb-3 flex items-center justify-center bg-gradient-to-br',
                preset.color
              )}>
                <preset.icon className="w-5 h-5 text-white" />
              </div>

              {/* Content */}
              <div className="relative">
                <h3 className="font-semibold mb-1">{preset.name}</h3>
                <p className="text-xs text-muted-foreground mb-3">
                  {preset.description}
                </p>

                {/* Settings preview */}
                <div className="text-xs space-y-1 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Format:</span>
                    <span className="font-medium uppercase">{preset.settings.format}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quality:</span>
                    <span className="font-medium">{preset.settings.quality}%</span>
                  </div>
                  {preset.settings.maxDimension && (
                    <div className="flex justify-between">
                      <span>Max size:</span>
                      <span className="font-medium">{preset.settings.maxDimension}px</span>
                    </div>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-6 p-4 bg-muted/50 rounded-lg">
          <p className="text-sm text-muted-foreground">
            💡 <strong>Tip:</strong> You can further customize any preset after selection,
            or create your own custom settings from scratch.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}