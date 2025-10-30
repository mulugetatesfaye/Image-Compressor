import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function getFileExtension(filename: string): string {
  return filename.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2);
}

export function getMimeType(format: string): string {
  const mimeTypes: Record<string, string> = {
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    avif: 'image/avif',
    gif: 'image/gif',
  };
  return mimeTypes[format.toLowerCase()] || 'image/jpeg';
}

export function isAnimated(file: File): boolean {
  return file.type === 'image/gif' || file.type === 'image/webp';
}

export async function createImagePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function estimateCompressionTime(
  fileSize: number,
  mode: 'client' | 'server',
  networkSpeed?: number
): number {
  // Rough estimates in seconds
  const clientSpeed = 5_000_000; // 5MB/s processing
  const serverSpeed = 10_000_000; // 10MB/s processing
  const uploadSpeed = networkSpeed || 1_000_000; // 1MB/s default

  if (mode === 'client') {
    return fileSize / clientSpeed;
  } else {
    const uploadTime = fileSize / uploadSpeed;
    const processTime = fileSize / serverSpeed;
    const downloadTime = (fileSize * 0.5) / uploadSpeed; // Assume 50% compression
    return uploadTime + processTime + downloadTime;
  }
}