// lib/sizeTargetCompressor.ts

export class SizeTargetCompressor {
  async compressToSize(
    file: File,
    targetSizeBytes: number,
    options: {
      format?: "jpeg" | "webp" | "avif";
      maxIterations?: number;
      qualityRange?: [number, number];
    } = {}
  ): Promise<{
    blob: Blob;
    actualSize: number;
    quality: number;
    iterations: number;
  }> {
    const {
      format = "webp",
      maxIterations = 8,
      qualityRange = [60, 95],
    } = options;

    let [minQuality, maxQuality] = qualityRange;
    let currentQuality = Math.floor((minQuality + maxQuality) / 2);
    let iterations = 0;
    let bestBlob: Blob | null = null;
    let bestQuality = currentQuality;

    // Binary search for optimal quality
    while (iterations < maxIterations && maxQuality - minQuality > 2) {
      iterations++;
      currentQuality = Math.floor((minQuality + maxQuality) / 2);

      const blob = await this.compress(file, format, currentQuality);

      if (blob.size <= targetSizeBytes) {
        // Success! But try higher quality
        bestBlob = blob;
        bestQuality = currentQuality;
        minQuality = currentQuality;
      } else {
        // Too large, reduce quality
        maxQuality = currentQuality;
      }

      // Early exit if we're very close
      if (Math.abs(blob.size - targetSizeBytes) < targetSizeBytes * 0.02) {
        bestBlob = blob;
        bestQuality = currentQuality;
        break;
      }
    }

    // If still too large, try minimum quality
    if (!bestBlob || bestBlob.size > targetSizeBytes) {
      bestBlob = await this.compress(file, format, minQuality);
      bestQuality = minQuality;
    }

    return {
      blob: bestBlob,
      actualSize: bestBlob.size,
      quality: bestQuality,
      iterations,
    };
  }

  private async compress(
    file: File,
    format: string,
    quality: number
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Compression failed"));
          },
          `image/${format}`,
          quality / 100
        );
      };

      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  // With resize fallback if quality alone isn't enough
  async compressToSizeWithResize(
    file: File,
    targetSizeBytes: number
  ): Promise<{
    blob: Blob;
    actualSize: number;
    quality: number;
    scale: number;
  }> {
    // First try without resizing
    let result = await this.compressToSize(file, targetSizeBytes);

    // If still too large, try resizing
    if (result.actualSize > targetSizeBytes) {
      const img = new Image();
      await new Promise((resolve) => {
        img.onload = resolve;
        img.src = URL.createObjectURL(file);
      });

      // Calculate scale needed
      let scale = 0.9;
      while (scale > 0.3) {
        const resized = await this.resizeImage(img, scale);
        result = await this.compressToSize(resized, targetSizeBytes);

        if (result.actualSize <= targetSizeBytes) {
          return { ...result, scale };
        }

        scale -= 0.1;
      }

      return { ...result, scale: 0.3 };
    }

    return { ...result, scale: 1.0 };
  }

  private async resizeImage(
    img: HTMLImageElement,
    scale: number
  ): Promise<File> {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    canvas.width = img.width * scale;
    canvas.height = img.height * scale;

    ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(new File([blob], "resized.png", { type: blob.type }));
        } else {
          reject(new Error("Resize failed"));
        }
      });
    });
  }
}
