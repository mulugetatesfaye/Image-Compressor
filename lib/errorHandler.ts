import { toast } from 'sonner';

export class CompressionError extends Error {
  constructor(
    message: string,
    public type: 'validation' | 'compression' | 'upload' | 'download' | 'network',
    public fileId?: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'CompressionError';
  }
}

export function handleError(error: unknown, context?: string) {
  console.error('Error:', error);

  let message = 'An unexpected error occurred';
  let description = '';

  if (error instanceof CompressionError) {
    message = error.message;
    
    switch (error.type) {
      case 'validation':
        description = 'Please check your file and try again.';
        break;
      case 'compression':
        description = 'The compression process failed. Try a different quality setting.';
        break;
      case 'upload':
        description = 'Failed to upload file. Check your connection and try again.';
        break;
      case 'download':
        description = 'Failed to download file. Please try again.';
        break;
      case 'network':
        description = 'Network error. Please check your connection.';
        break;
    }
  } else if (error instanceof Error) {
    message = error.message;
  }

  toast.error(message, {
    description,
    duration: 5000,
    action: context ? {
      label: 'Retry',
      onClick: () => {
        // Implement retry logic
      },
    } : undefined,
  });
}

export function validateImageFile(file: File): void {
  const MAX_SIZE = 100 * 1024 * 1024; // 100MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new CompressionError(
      `Invalid file type: ${file.type}`,
      'validation'
    );
  }

  if (file.size > MAX_SIZE) {
    throw new CompressionError(
      `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB (max: 100MB)`,
      'validation'
    );
  }

  if (file.size === 0) {
    throw new CompressionError(
      'File is empty',
      'validation'
    );
  }
}

export function showSuccess(message: string, description?: string) {
  toast.success(message, {
    description,
    duration: 3000,
  });
}

export function showInfo(message: string, description?: string) {
  toast.info(message, {
    description,
    duration: 3000,
  });
}