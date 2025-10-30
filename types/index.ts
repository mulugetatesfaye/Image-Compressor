export type CompressionFormat = 'jpeg' | 'png' | 'webp' | 'avif' | 'gif' | 'auto';

export type CompressionMode = 'client' | 'server' | 'auto';

export interface CompressionSettings {
  format: CompressionFormat;
  quality: number;
  width?: number;
  height?: number;
  maxDimension?: number;
  maintainAspectRatio: boolean;
  stripMetadata: boolean;
  preserveTransparency: boolean;
  preserveAnimation: boolean;
}

export interface FileItem {
  id: string;
  file: File;
  preview?: string;
  originalSize: number;
  compressedSize?: number;
  compressedBlob?: Blob;
  status: 'pending' | 'compressing' | 'uploading' | 'completed' | 'error' | 'cancelled';
  progress: number;
  error?: string;
  settings: CompressionSettings;
  mode: CompressionMode;
  uploadId?: string;
  jobId?: string;
}

export interface UploadSession {
  uploadId: string;
  fileId: string;
  chunkSize: number;
  totalChunks: number;
  uploadedChunks: number[];
  filePath?: string;
  userId?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  createdAt: number;
}

export interface CompressionJob {
  jobId: string;
  userId?: string;
  files: {
    originalName: string;
    originalSize: number;
    compressedSize: number;
    format: string;
    settings: CompressionSettings;
  }[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: number;
  completedAt?: number;
}

export interface NetworkStatus {
  effectiveType: '4g' | '3g' | '2g' | 'slow-2g';
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

export interface UploadProgress {
  uploadId: string;
  loaded: number;
  total: number;
  percentage: number;
  chunkIndex: number;
  totalChunks: number;
}

export interface ServerCompressionResult {
  buffer: Buffer;
  format: string;
  size: number;
  width: number;
  height: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface CompressionResult {
  jobId: string;
  originalSize: number;
  compressedSize: number;
  format: string;
  width: number;
  height: number;
  downloadUrl?: string;
}

// Add to existing types
export interface CompressionPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  settings: CompressionSettings;
  color: string;
}

export interface PersistedState {
  files: Omit<FileItem, 'file' | 'compressedBlob'>[];
  globalSettings: CompressionSettings;
  mode: CompressionMode;
  timestamp: number;
}

export interface ErrorLog {
  id: string;
  timestamp: number;
  type: 'validation' | 'compression' | 'upload' | 'download' | 'network';
  message: string;
  fileId?: string;
  stack?: string;
}