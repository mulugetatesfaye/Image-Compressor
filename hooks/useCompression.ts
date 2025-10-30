import { create } from 'zustand';
import { FileItem, CompressionSettings, CompressionMode } from '@/types';
import { generateId } from '@/lib/utils';

interface CompressionStore {
  files: FileItem[];
  globalSettings: CompressionSettings;
  isProcessing: boolean;
  addFiles: (files: File[]) => void;
  removeFile: (id: string) => void;
  updateFile: (id: string, updates: Partial<FileItem>) => void;
  updateFileSettings: (id: string, settings: Partial<CompressionSettings>) => void;
  updateGlobalSettings: (settings: Partial<CompressionSettings>) => void;
  applyGlobalSettings: () => void;
  clearCompleted: () => void;
  reset: () => void;
}

const defaultSettings: CompressionSettings = {
  format: 'auto',
  quality: 80,
  maintainAspectRatio: true,
  stripMetadata: true,
  preserveTransparency: true,
  preserveAnimation: true,
};

export const useCompression = create<CompressionStore>((set, get) => ({
  files: [],
  globalSettings: defaultSettings,
  isProcessing: false,

  addFiles: (newFiles: File[]) => {
    const fileItems: FileItem[] = newFiles.map((file) => ({
      id: generateId(),
      file,
      originalSize: file.size,
      status: 'pending',
      progress: 0,
      settings: { ...get().globalSettings },
      mode: 'auto' as CompressionMode,
    }));

    set((state) => ({ files: [...state.files, ...fileItems] }));
  },

  removeFile: (id: string) => {
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
    }));
  },

  updateFile: (id: string, updates: Partial<FileItem>) => {
    set((state) => ({
      files: state.files.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    }));
  },

  updateFileSettings: (id: string, settings: Partial<CompressionSettings>) => {
    set((state) => ({
      files: state.files.map((f) =>
        f.id === id ? { ...f, settings: { ...f.settings, ...settings } } : f
      ),
    }));
  },

  updateGlobalSettings: (settings: Partial<CompressionSettings>) => {
    set((state) => ({
      globalSettings: { ...state.globalSettings, ...settings },
    }));
  },

  applyGlobalSettings: () => {
    const globalSettings = get().globalSettings;
    set((state) => ({
      files: state.files.map((f) => ({
        ...f,
        settings: { ...globalSettings },
      })),
    }));
  },

  clearCompleted: () => {
    set((state) => ({
      files: state.files.filter((f) => f.status !== 'completed'),
    }));
  },

  reset: () => {
    set({ files: [], isProcessing: false });
  },
}));