'use client';

import { CompressionSettings, CompressionFormat } from '@/types';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';

interface SettingsPanelProps {
  settings: CompressionSettings;
  onChange: (settings: Partial<CompressionSettings>) => void;
  title?: string;
}

export function SettingsPanel({ settings, onChange, title }: SettingsPanelProps) {
  return (
    <div className="space-y-6">
      {title && <h3 className="font-semibold text-lg">{title}</h3>}

      {/* Format */}
      <div className="space-y-2">
        <Label htmlFor="format" className="text-sm font-medium">Output Format</Label>
        <Select
          value={settings.format}
          onValueChange={(value) => onChange({ format: value as CompressionFormat })}
        >
          <SelectTrigger id="format">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto (keep original)</SelectItem>
            <SelectItem value="jpeg">JPEG</SelectItem>
            <SelectItem value="png">PNG</SelectItem>
            <SelectItem value="webp">WebP (recommended)</SelectItem>
            <SelectItem value="avif">AVIF (smallest)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Quality */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <Label htmlFor="quality" className="text-sm font-medium">Quality</Label>
          <span className="text-sm font-semibold text-primary">{settings.quality}%</span>
        </div>
        <Slider
          id="quality"
          min={1}
          max={100}
          step={1}
          value={[settings.quality]}
          onValueChange={([value]) => onChange({ quality: value })}
          className="cursor-pointer"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Smaller file</span>
          <span>Better quality</span>
        </div>
      </div>

      {/* Resize */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Resize (optional)</Label>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="width" className="text-xs text-muted-foreground">Width (px)</Label>
            <Input
              id="width"
              type="number"
              placeholder="Auto"
              value={settings.width || ''}
              onChange={(e) =>
                onChange({ width: e.target.value ? parseInt(e.target.value) : undefined })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="height" className="text-xs text-muted-foreground">Height (px)</Label>
            <Input
              id="height"
              type="number"
              placeholder="Auto"
              value={settings.height || ''}
              onChange={(e) =>
                onChange({ height: e.target.value ? parseInt(e.target.value) : undefined })
              }
            />
          </div>
        </div>
      </div>

      {/* Advanced Options */}
      <div className="space-y-3 pt-3 border-t">
        <div className="flex items-center justify-between">
          <Label htmlFor="aspect" className="text-sm cursor-pointer">
            Lock aspect ratio
          </Label>
          <Switch
            id="aspect"
            checked={settings.maintainAspectRatio}
            onCheckedChange={(checked) => onChange({ maintainAspectRatio: checked })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="metadata" className="text-sm cursor-pointer">
            Remove metadata (EXIF)
          </Label>
          <Switch
            id="metadata"
            checked={settings.stripMetadata}
            onCheckedChange={(checked) => onChange({ stripMetadata: checked })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="transparency" className="text-sm cursor-pointer">
            Preserve transparency
          </Label>
          <Switch
            id="transparency"
            checked={settings.preserveTransparency}
            onCheckedChange={(checked) => onChange({ preserveTransparency: checked })}
          />
        </div>
      </div>
    </div>
  );
}