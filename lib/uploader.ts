import axios, { AxiosProgressEvent } from 'axios';
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { UploadProgress, UploadSession, CompressionSettings, CompressionResult } from '@/types';

const CHUNK_SIZE = 1024 * 1024 * 2; // 2MB chunks
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

interface UploadDB extends DBSchema {
  uploads: {
    key: string;
    value: UploadSession;
  };
}

export class ResumableUploader {
  private db: IDBPDatabase<UploadDB> | null = null;

  async init(): Promise<void> {
    if (typeof window === 'undefined') return;
    this.db = await openDB<UploadDB>('compressor-uploads', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('uploads')) {
          db.createObjectStore('uploads', { keyPath: 'uploadId' });
        }
      },
    });
  }

  async initiateUpload(
    fileId: string,
    file: File,
    userId?: string
  ): Promise<{ uploadId: string; chunkSize: number; totalChunks: number }> {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

    const response = await axios.post<{ uploadId: string }>('/api/upload/init', {
      fileId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      totalChunks,
      userId,
    });

    const { uploadId } = response.data;

    // Store in IndexedDB
    if (this.db) {
      const session: UploadSession = {
        uploadId,
        fileId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        uploadedChunks: [],
        totalChunks,
        userId,
        createdAt: Date.now(),
        chunkSize: CHUNK_SIZE,
      };
      await this.db.put('uploads', session);
    }

    return {
      uploadId,
      chunkSize: CHUNK_SIZE,
      totalChunks,
    };
  }

  async uploadFile(
    uploadId: string,
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<string> {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    let uploadedChunks: number[] = [];

    // Try to resume
    if (this.db) {
      const session = await this.db.get('uploads', uploadId);
      if (session) {
        uploadedChunks = session.uploadedChunks;
      }
    }

    // Upload chunks
    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      if (uploadedChunks.includes(chunkIndex)) {
        // Already uploaded, skip
        onProgress?.({
          uploadId,
          loaded: (chunkIndex + 1) * CHUNK_SIZE,
          total: file.size,
          percentage: ((chunkIndex + 1) / totalChunks) * 100,
          chunkIndex,
          totalChunks,
        });
        continue;
      }

      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const chunk = file.slice(start, end);

      await this.uploadChunk(uploadId, chunkIndex, chunk, (loaded) => {
        const totalLoaded = chunkIndex * CHUNK_SIZE + loaded;
        onProgress?.({
          uploadId,
          loaded: totalLoaded,
          total: file.size,
          percentage: (totalLoaded / file.size) * 100,
          chunkIndex,
          totalChunks,
        });
      });

      uploadedChunks.push(chunkIndex);

      // Update IndexedDB
      if (this.db) {
        const session = await this.db.get('uploads', uploadId);
        if (session) {
          session.uploadedChunks = uploadedChunks;
          await this.db.put('uploads', session);
        }
      }
    }

    return uploadId;
  }

  private async uploadChunk(
    uploadId: string,
    chunkIndex: number,
    chunk: Blob,
    onProgress?: (loaded: number) => void,
    retryCount = 0
  ): Promise<void> {
    try {
      const formData = new FormData();
      formData.append('uploadId', uploadId);
      formData.append('chunkIndex', chunkIndex.toString());
      formData.append('chunk', chunk);

      await axios.put('/api/upload/chunk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent: AxiosProgressEvent) => {
          onProgress?.(progressEvent.loaded);
        },
      });
    } catch (error) {
      if (retryCount < MAX_RETRIES) {
        await new Promise((resolve) =>
          setTimeout(resolve, RETRY_DELAY * Math.pow(2, retryCount))
        );
        return this.uploadChunk(
          uploadId,
          chunkIndex,
          chunk,
          onProgress,
          retryCount + 1
        );
      }
      throw error;
    }
  }

  async completeUpload(
    uploadId: string,
    settings: CompressionSettings
  ): Promise<CompressionResult> {
    const response = await axios.post<CompressionResult>('/api/upload/complete', {
      uploadId,
      settings,
    });

    // Clean up IndexedDB
    if (this.db) {
      await this.db.delete('uploads', uploadId);
    }

    return response.data;
  }

  async cancelUpload(uploadId: string): Promise<void> {
    if (this.db) {
      await this.db.delete('uploads', uploadId);
    }
  }
}

export const uploader = new ResumableUploader();