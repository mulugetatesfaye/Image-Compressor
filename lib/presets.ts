import { CompressionSettings } from '@/types';
import { Globe, Share2, Image as ImageIcon, Minimize2, Shield, Smartphone, LucideIcon } from 'lucide-react';

export interface Preset {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  color: string;
  settings: CompressionSettings;
  recommended?: string;
}

export const COMPRESSION_PRESETS: Record<string, Preset> = {
  web: {
    id: 'web',
    name: 'Web Optimized',
    description: 'Perfect for websites and blogs',
    icon: Globe,
    color: 'from-blue-500 to-cyan-500',
    recommended: 'Most Popular',
    settings: {
      format: 'webp',
      quality: 80,
      maxDimension: 1920,
      maintainAspectRatio: true,
      stripMetadata: true,
      preserveTransparency: true,
      preserveAnimation: false,
    },
  },
  social: {
    id: 'social',
    name: 'Social Media',
    description: 'Instagram, Facebook, Twitter',
    icon: Share2,
    color: 'from-pink-500 to-rose-500',
    settings: {
      format: 'jpeg',
      quality: 85,
      maxDimension: 2048,
      maintainAspectRatio: true,
      stripMetadata: true,
      preserveTransparency: false,
      preserveAnimation: false,
    },
  },
  thumbnail: {
    id: 'thumbnail',
    name: 'Thumbnails',
    description: 'Small previews and icons',
    icon: ImageIcon,
    color: 'from-purple-500 to-indigo-500',
    settings: {
      format: 'jpeg',
      quality: 70,
      maxDimension: 500,
      maintainAspectRatio: true,
      stripMetadata: true,
      preserveTransparency: false,
      preserveAnimation: false,
    },
  },
  mobile: {
    id: 'mobile',
    name: 'Mobile Apps',
    description: 'Optimized for mobile devices',
    icon: Smartphone,
    color: 'from-green-500 to-emerald-500',
    settings: {
      format: 'webp',
      quality: 75,
      maxDimension: 1080,
      maintainAspectRatio: true,
      stripMetadata: true,
      preserveTransparency: true,
      preserveAnimation: false,
    },
  },
  maximum: {
    id: 'maximum',
    name: 'Maximum Compression',
    description: 'Smallest file size possible',
    icon: Minimize2,
    color: 'from-orange-500 to-red-500',
    settings: {
      format: 'webp',
      quality: 60,
      maxDimension: 1280,
      maintainAspectRatio: true,
      stripMetadata: true,
      preserveTransparency: false,
      preserveAnimation: false,
    },
  },
  lossless: {
    id: 'lossless',
    name: 'Lossless Quality',
    description: 'No quality degradation',
    icon: Shield,
    color: 'from-teal-500 to-cyan-500',
    recommended: 'Best Quality',
    settings: {
      format: 'png',
      quality: 100,
      maintainAspectRatio: true,
      stripMetadata: false,
      preserveTransparency: true,
      preserveAnimation: true,
    },
  },
};

export function getPresetById(id: string): Preset | undefined {
  return COMPRESSION_PRESETS[id];
}

export function getPresetRecommendation(fileSize: number, fileType: string): string {
  if (fileType.includes('png') && fileSize > 5_000_000) {
    return 'web';
  }
  if (fileType.includes('gif')) {
    return 'lossless';
  }
  if (fileSize > 10_000_000) {
    return 'maximum';
  }
  return 'web';
}