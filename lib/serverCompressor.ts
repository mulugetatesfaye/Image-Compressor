import sharp, { Sharp } from 'sharp';
import { CompressionSettings, ServerCompressionResult } from '@/types';

export class ServerCompressor {
  async compress(
    inputBuffer: Buffer,
    settings: CompressionSettings
  ): Promise<ServerCompressionResult> {
    let pipeline: Sharp = sharp(inputBuffer);

    // Get metadata
    const metadata = await pipeline.metadata();

    // Resize if needed
    if (settings.width || settings.height || settings.maxDimension) {
      const resizeOptions: sharp.ResizeOptions = {
        width: settings.width,
        height: settings.height,
        fit: settings.maintainAspectRatio ? 'inside' : 'fill',
        withoutEnlargement: true,
      };

      if (settings.maxDimension) {
        const maxDim = settings.maxDimension;
        resizeOptions.width = maxDim;
        resizeOptions.height = maxDim;
        resizeOptions.fit = 'inside';
      }

      pipeline = pipeline.resize(resizeOptions);
    }

    // Strip metadata if requested
    if (settings.stripMetadata) {
      pipeline = pipeline.withMetadata({
        // Remove all metadata
        orientation: undefined,
      });
    }

    // Determine output format
    let outputFormat = settings.format === 'auto' 
      ? (metadata.format || 'jpeg') 
      : settings.format;

    // Handle animated images (for GIF)
    const isAnimated = (metadata.pages || 0) > 1;

    // Apply format-specific compression
    switch (outputFormat) {
      case 'jpeg':
        pipeline = pipeline.jpeg({
          quality: settings.quality,
          progressive: true,
          mozjpeg: true,
        });
        break;

      case 'png':
        pipeline = pipeline.png({
          quality: settings.quality,
          compressionLevel: 9,
          progressive: true,
        });
        break;

      case 'webp':
        pipeline = pipeline.webp({
          quality: settings.quality,
          lossless: settings.quality > 90,
          // nearLossless is only for lossless mode
          effort: 4,
        });
        break;

      case 'avif':
        pipeline = pipeline.avif({
          quality: settings.quality,
          effort: 4,
        });
        break;

      case 'gif':
        // For GIF, use appropriate options
        pipeline = pipeline.gif({
          // GIF options are limited in sharp
          effort: 7,
        });
        break;

      default:
        pipeline = pipeline.jpeg({ quality: settings.quality });
        outputFormat = 'jpeg';
    }

    // If animated and preserveAnimation is true, handle differently
    if (isAnimated && settings.preserveAnimation && outputFormat === 'gif') {
      // Sharp doesn't support animated GIF preservation well
      // For production, you might want to use a different library like gifsicle
      // For now, we'll just process the first frame
      console.warn('Animated GIF preservation not fully supported - processing first frame');
    }

    // Execute compression
    const buffer = await pipeline.toBuffer();
    const info = await sharp(buffer).metadata();

    return {
      buffer,
      format: outputFormat,
      size: buffer.length,
      width: info.width || 0,
      height: info.height || 0,
    };
  }

  async compressMultiple(
    files: Array<{ buffer: Buffer; settings: CompressionSettings }>
  ): Promise<ServerCompressionResult[]> {
    // Process with concurrency limit
    const concurrency = parseInt(process.env.COMPRESSION_CONCURRENCY || '4');
    const results: ServerCompressionResult[] = [];

    for (let i = 0; i < files.length; i += concurrency) {
      const batch = files.slice(i, i + concurrency);
      const batchResults = await Promise.all(
        batch.map(({ buffer, settings }) => this.compress(buffer, settings))
      );
      results.push(...batchResults);
    }

    return results;
  }
}

export const serverCompressor = new ServerCompressor();