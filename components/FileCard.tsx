'use client';

import { FileItem } from '@/types';
import { formatBytes, createImagePreview } from '@/lib/utils';
import { X, Download, AlertCircle, CheckCircle2, FileImage } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useState, useEffect } from 'react';

interface FileCardProps {
  file: FileItem;
  onRemove: () => void;
  onDownload?: () => void;
}

export function FileCard({ file, onRemove, onDownload }: FileCardProps) {
  const [preview, setPreview] = useState<string | undefined>(file.preview);

  useEffect(() => {
    // Only create preview if not already set
    if (!preview && !file.preview) {
      let cancelled = false;
      
      createImagePreview(file.file)
        .then((url) => {
          if (!cancelled) {
            setPreview(url);
          }
        })
        .catch((error: Error) => {
          console.error('Failed to create preview:', error);
        });

      return () => {
        cancelled = true;
      };
    }
  }, [file.file, file.preview, preview]);

  const compressionRatio =
    file.compressedSize && file.originalSize
      ? ((1 - file.compressedSize / file.originalSize) * 100).toFixed(1)
      : null;

  return (
    <div className="border rounded-lg p-4 bg-card" role="article" aria-label={`File: ${file.file.name}`}>
      <div className="flex gap-4">
        {/* Preview */}
        <div className="flex-shrink-0">
          {preview ? (
            <img
              src={preview}
              alt={`Preview of ${file.file.name}`}
              className="w-20 h-20 object-cover rounded"
            />
          ) : (
            <div className="w-20 h-20 bg-muted rounded flex items-center justify-center">
              <FileImage className="w-8 h-8 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate" title={file.file.name}>
                {file.file.name}
              </p>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                <span>{formatBytes(file.originalSize)}</span>
                {file.compressedSize && (
                  <>
                    <span>→</span>
                    <span className="text-green-600 font-medium">
                      {formatBytes(file.compressedSize)}
                    </span>
                    <span className="text-green-600">(-{compressionRatio}%)</span>
                  </>
                )}
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={onRemove}
              aria-label={`Remove ${file.file.name}`}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Status */}
          <div className="mt-3">
            {file.status === 'pending' && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                <span>Ready to compress</span>
              </div>
            )}

            {(file.status === 'compressing' || file.status === 'uploading') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {file.status === 'compressing' ? 'Compressing...' : 'Uploading...'}
                  </span>
                  <span className="font-medium">{Math.round(file.progress)}%</span>
                </div>
                <Progress value={file.progress} aria-label="Progress" />
              </div>
            )}

            {file.status === 'completed' && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Complete</span>
                </div>
                {onDownload && (
                  <Button
                    size="sm"
                    onClick={onDownload}
                    aria-label={`Download compressed ${file.file.name}`}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                )}
              </div>
            )}

            {file.status === 'error' && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="w-4 h-4" />
                <span>{file.error || 'Compression failed'}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}