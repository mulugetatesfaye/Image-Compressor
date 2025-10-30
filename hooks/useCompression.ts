import { create } from 'zustand';
import { FileItem, CompressionSettings, CompressionMode } from '@/types';
import { generateId } from '@/lib/utils';
import { persistenceManager } from '@/lib/persistence';
import { validateImageFile, CompressionError, handleError, showSuccess } from '@/lib/errorHandler';

interface CompressionStore {
  files: FileItem[];
  globalSettings: CompressionSettings;
  isProcessing: boolean;
  currentPreset: string | null;
  
  // Actions
  addFiles: (files: File[]) => void;
  removeFile: (id: string) => void;
  updateFile: (id: string, updates: Partial<FileItem>) => void;
  updateFileSettings: (id: string, settings: Partial<CompressionSettings>) => void;
  updateGlobalSettings: (settings: Partial<CompressionSettings>) => void;
  applyGlobalSettings: () => void;
  applyPreset: (presetId: string, settings: CompressionSettings) => void;
  clearCompleted: () => void;
  reset: () => void;
  
  // Persistence
  saveState: () => Promise<void>;
  loadState: () => Promise<void>;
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
  currentPreset: null,

  addFiles: (newFiles: File[]) => {
    try {
      // Validate all files first
      newFiles.forEach(validateImageFile);

      const fileItems: FileItem[] = newFiles.map((file) => ({
        id: generateId(),
        file,
        originalSize: file.size,
        status: 'pending' as const,
        progress: 0,
        settings: { ...get().globalSettings },
        mode: 'auto' as CompressionMode,
      }));

      set((state) => ({ files: [...state.files, ...fileItems] }));
      
      showSuccess(`Added ${newFiles.length} file${newFiles.length > 1 ? 's' : ''}`);
      
      // Auto-save state
      setTimeout(() => get().saveState(), 100);
    } catch (error) {
      handleError(error);
    }
  },

  removeFile: (id: string) => {
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
    }));
    
    persistenceManager.deleteFile(id);
    get().saveState();
  },

  updateFile: (id: string, updates: Partial<FileItem>) => {
    set((state) => ({
      files: state.files.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    }));
    
    // Save state after updates
    if (updates.status === 'completed' || updates.status === 'error') {
      get().saveState();
    }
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
      currentPreset: null, // Clear preset when manually changing settings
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
    
    showSuccess('Settings applied to all files');
  },

  applyPreset: (presetId: string, settings: CompressionSettings) => {
    set({
      globalSettings: settings,
      currentPreset: presetId,
    });
    
    // Also apply to all existing files
    get().applyGlobalSettings();
  },

  clearCompleted: () => {
    const completedFiles = get().files.filter((f) => f.status === 'completed');
    
    set((state) => ({
      files: state.files.filter((f) => f.status !== 'completed'),
    }));
    
    // Clean up persisted blobs
    completedFiles.forEach((f) => persistenceManager.deleteFile(f.id));
    
    showSuccess(`Cleared ${completedFiles.length} completed file${completedFiles.length > 1 ? 's' : ''}`);
    get().saveState();
  },

  reset: () => {
    set({ files: [], isProcessing: false, currentPreset: null });
    persistenceManager.clearState();
  },

  saveState: async () => {
    const { files, globalSettings } = get();
    await persistenceManager.saveState(files, globalSettings, 'client');
  },

  loadState: async () => {
    const state = await persistenceManager.loadState();
    if (!state) return;

    // Reconstruct files from persisted state
    const files: FileItem[] = [];
    
    for (const pFile of state.files) {
      const originalBlob = await persistenceManager.getFileBlob(pFile.id, 'original');
      const compressedBlob = await persistenceManager.getFileBlob(pFile.id, 'compressed');
      
      if (originalBlob) {
        const file = new File([originalBlob], pFile.fileName, { type: pFile.fileType });
        
        files.push({
          id: pFile.id,
          file,
          originalSize: pFile.originalSize,
          compressedSize: pFile.compressedSize,
          compressedBlob: compressedBlob || undefined,
          status: pFile.status,
          progress: pFile.progress,
          settings: pFile.settings,
          mode: pFile.mode,
          jobId: pFile.jobId,
        });
      }
    }

    if (files.length > 0) {
      set({
        files,
        globalSettings: state.globalSettings,
      });
      
      showSuccess(`Restored ${files.length} file${files.length > 1 ? 's' : ''} from previous session`);
    }
  },
}));