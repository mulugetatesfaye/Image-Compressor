'use client';

import { useCallback, useState } from 'react';
import { Upload, FileImage } from 'lucide-react';
import { cn } from '@/lib/utils';
import { validateBatch } from '@/lib/validation';

interface DragDropZoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

export function DragDropZone({ onFilesSelected, disabled }: DragDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);

      if (disabled) return;

      const files = Array.from(e.dataTransfer.files).filter((file) =>
        file.type.startsWith('image/')
      );

      const validation = validateBatch(files);
      if (!validation.valid) {
        alert(validation.error);
        return;
      }

      onFilesSelected(files);
    },
    [onFilesSelected, disabled]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      const validation = validateBatch(files);
      
      if (!validation.valid) {
        alert(validation.error);
        return;
      }

      onFilesSelected(files);
      e.target.value = ''; // Reset input
    },
    [onFilesSelected]
  );

  return (
    <div
      className={cn(
        'relative border-2 border-dashed rounded-lg p-12 text-center transition-colors',
        isDragging
          ? 'border-primary bg-primary/10'
          : 'border-muted-foreground/25 hover:border-primary/50',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
      onDrop={handleDrop}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
    >
      <input
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileInput}
        disabled={disabled}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        id="file-upload"
        aria-label="Upload images"
      />
      
      <div className="flex flex-col items-center gap-4">
        {isDragging ? (
          <FileImage className="w-12 h-12 text-primary" aria-hidden="true" />
        ) : (
          <Upload className="w-12 h-12 text-muted-foreground" aria-hidden="true" />
        )}
        
        <div className="space-y-2">
          <p className="text-lg font-medium">
            {isDragging ? 'Drop images here' : 'Drag images here, or click to select'}
          </p>
          <p className="text-sm text-muted-foreground">
            Supports JPG, PNG, WebP, AVIF, GIF — up to 100MB per file
          </p>
        </div>
      </div>
    </div>
  );
}

// Also export as default for convenience
export default DragDropZone;