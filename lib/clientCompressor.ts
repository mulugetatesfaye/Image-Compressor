import imageCompression, { Options } from 'browser-image-compression';
import { CompressionSettings } from '@/types';

export interface CompressionOptions extends CompressionSettings {
  onProgress?: (progress: number) => void;
}

export class ClientCompressor {
  private static instance: ClientCompressor;

  static getInstance(): ClientCompressor {
    if (!ClientCompressor.instance) {
      ClientCompressor.instance = new ClientCompressor();
    }
    return ClientCompressor.instance;
  }

  async compressFile(
    file: File,
    options: CompressionOptions
  ): Promise<Blob> {
    const {
      format,
      quality,
      width,
      height,
      maxDimension,
      stripMetadata,
      preserveTransparency,
      onProgress,
    } = options;

    try {
      // Check device capabilities
      if (!this.canCompress(file.size)) {
        throw new Error('File too large for client-side compression');
      }

      // Use browser-image-compression for most cases
      const compressionOptions: Options = {
        maxSizeMB: (file.size / 1024 / 1024) * (quality / 100),
        maxWidthOrHeight: maxDimension || width || height || undefined,
        useWebWorker: true,
        fileType: this.getOutputMimeType(format, file.type),
        initialQuality: quality / 100,
        preserveExif: !stripMetadata,
        onProgress: onProgress ? (p: number) => onProgress(p) : undefined,
      };

      const compressedFile = await imageCompression(file, compressionOptions);

      // Handle transparency preservation
      if (preserveTransparency && this.supportsTransparency(format)) {
        return compressedFile;
      }

      // For advanced cases (AVIF, WebP with specific settings), use canvas
      if (format === 'avif' || format === 'webp') {
        return await this.compressWithCanvas(file, options);
      }

      return compressedFile;
    } catch (error) {
      console.error('Client compression failed:', error);
      throw error;
    }
  }

  private async compressWithCanvas(
    file: File,
    options: CompressionOptions
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();

      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result === 'string') {
          img.src = result;
        }
      };

      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        // Calculate dimensions
        if (options.maxDimension) {
          const max = options.maxDimension;
          if (width > height && width > max) {
            height = (height / width) * max;
            width = max;
          } else if (height > max) {
            width = (width / height) * max;
            height = max;
          }
        } else {
          if (options.width) width = options.width;
          if (options.height) height = options.height;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Handle transparency
        if (!options.preserveTransparency) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Canvas toBlob failed'));
            }
          },
          this.getOutputMimeType(options.format, file.type),
          options.quality / 100
        );
      };

      img.onerror = () => reject(new Error('Image load failed'));
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }

  private canCompress(fileSize: number): boolean {
    // Check available memory (if API available)
    if ('deviceMemory' in navigator) {
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
      // Require at least 2GB for files over 10MB
      if (fileSize > 10_000_000 && memory && memory < 2) {
        return false;
      }
    }

    // Max 50MB for client-side compression
    return fileSize <= 50_000_000;
  }

  private getOutputMimeType(format: string, originalType: string): string {
    if (format === 'auto') {
      return originalType;
    }
    const mimeTypes: Record<string, string> = {
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      avif: 'image/avif',
      gif: 'image/gif',
    };
    return mimeTypes[format] || originalType;
  }

  private supportsTransparency(format: string): boolean {
    return ['png', 'webp', 'avif', 'gif'].includes(format);
  }

  // Check browser support for formats
  static async checkFormatSupport(): Promise<{
    webp: boolean;
    avif: boolean;
  }> {
    const testImages = {
      webp: 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=',
      avif: 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=',
    };

    const results = { webp: false, avif: false };

    for (const [format, dataUrl] of Object.entries(testImages)) {
      try {
        const img = new Image();
        const promise = new Promise<boolean>((resolve) => {
          img.onload = () => resolve(img.width > 0 && img.height > 0);
          img.onerror = () => resolve(false);
        });
        img.src = dataUrl;
        results[format as 'webp' | 'avif'] = await promise;
      } catch {
        results[format as 'webp' | 'avif'] = false;
      }
    }

    return results;
  }
}

export const clientCompressor = ClientCompressor.getInstance();