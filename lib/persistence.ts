import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { FileItem, CompressionSettings, CompressionMode } from '@/types';

interface PersistedFile {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  originalSize: number;
  compressedSize?: number;
  status: FileItem['status'];
  progress: number;
  settings: CompressionSettings;
  mode: CompressionMode;
  jobId?: string;
  timestamp: number;
}

interface PersistenceDB extends DBSchema {
  state: {
    key: string;
    value: {
      files: PersistedFile[];
      globalSettings: CompressionSettings;
      mode: CompressionMode;
      timestamp: number;
    };
  };
  fileBlobs: {
    key: string;
    value: {
      id: string;
      blob: Blob;
      type: 'original' | 'compressed';
    };
  };
}

class PersistenceManager {
  private db: IDBPDatabase<PersistenceDB> | null = null;
  private readonly DB_NAME = 'compressor-state';
  private readonly STATE_KEY = 'current-session';

  async init() {
    if (typeof window === 'undefined') return;

    this.db = await openDB<PersistenceDB>(this.DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('state')) {
          db.createObjectStore('state');
        }
        if (!db.objectStoreNames.contains('fileBlobs')) {
          db.createObjectStore('fileBlobs', { keyPath: 'id' });
        }
      },
    });
  }

  async saveState(
    files: FileItem[],
    globalSettings: CompressionSettings,
    mode: CompressionMode
  ) {
    if (!this.db) return;

    // Save file metadata
    const persistedFiles: PersistedFile[] = files.map((f) => ({
      id: f.id,
      fileName: f.file.name,
      fileSize: f.file.size,
      fileType: f.file.type,
      originalSize: f.originalSize,
      compressedSize: f.compressedSize,
      status: f.status,
      progress: f.progress,
      settings: f.settings,
      mode: f.mode,
      jobId: f.jobId,
      timestamp: Date.now(),
    }));

    await this.db.put('state', {
      files: persistedFiles,
      globalSettings,
      mode,
      timestamp: Date.now(),
    }, this.STATE_KEY);

    // Save file blobs separately (original files for resume)
    for (const file of files) {
      // Only save original files that haven't been compressed yet
      if (file.status === 'pending' || file.status === 'error') {
        await this.saveFileBlob(file.id, file.file, 'original');
      }
      
      // Save compressed blobs
      if (file.compressedBlob) {
        await this.saveFileBlob(file.id, file.compressedBlob, 'compressed');
      }
    }
  }

  async loadState(): Promise<{
    files: PersistedFile[];
    globalSettings: CompressionSettings;
    mode: CompressionMode;
  } | null> {
    if (!this.db) return null;

    const state = await this.db.get('state', this.STATE_KEY);
    if (!state) return null;

    // Check if state is recent (within last 24 hours)
    const isRecent = Date.now() - state.timestamp < 24 * 60 * 60 * 1000;
    if (!isRecent) {
      await this.clearState();
      return null;
    }

    return state;
  }

  async getFileBlob(fileId: string, type: 'original' | 'compressed'): Promise<Blob | null> {
    if (!this.db) return null;

    const record = await this.db.get('fileBlobs', `${fileId}-${type}`);
    return record?.blob || null;
  }

  private async saveFileBlob(fileId: string, blob: Blob, type: 'original' | 'compressed') {
    if (!this.db) return;

    await this.db.put('fileBlobs', {
      id: `${fileId}-${type}`,
      blob,
      type,
    });
  }

  async clearState() {
    if (!this.db) return;

    await this.db.clear('state');
    await this.db.clear('fileBlobs');
  }

  async deleteFile(fileId: string) {
    if (!this.db) return;

    await this.db.delete('fileBlobs', `${fileId}-original`);
    await this.db.delete('fileBlobs', `${fileId}-compressed`);
  }
}

export const persistenceManager = new PersistenceManager();