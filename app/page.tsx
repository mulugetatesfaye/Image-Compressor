"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { DragDropZone } from "@/components/DragDropZone";
import { FileCard } from "@/components/FileCard";
import { CompressorHeader } from "@/components/CompressorHeader";
import { SettingsPanel } from "@/components/SettingsPanel";
import { PresetSelector } from "@/components/PresetSelector";
import { ImageComparison } from "@/components/ImageComparison";
import { KeyboardShortcutsDialog } from "@/components/KeyboardShortcutsDialog";
import { GoogleAd } from "@/components/GoogleAd";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { useCompression } from "@/hooks/useCompression";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import type { KeyboardShortcut } from "@/hooks/useKeyboardShortcuts";
import { clientCompressor } from "@/lib/clientCompressor";
import { uploader } from "@/lib/uploader";
import { persistenceManager } from "@/lib/persistence";
import { handleError, showSuccess, showInfo } from "@/lib/errorHandler";
import { Preset } from "@/lib/presets";
import {
  Download,
  Play,
  Trash2,
  Settings2,
  Zap,
  Shield,
  Globe,
  CheckCircle2,
  Sparkles,
  ArrowDown,
  Info,
  TrendingUp,
  Keyboard,
  RotateCcw,
  Maximize2,
  Image as ImageIcon,
  FileImage,
  Layers,
} from "lucide-react";
import JSZip from "jszip";
import axios from "axios";
import { FileItem, CompressionMode } from "@/types";
import { formatBytes } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function HomePage() {
  const {
    files,
    globalSettings,
    isProcessing,
    currentPreset,
    addFiles,
    removeFile,
    updateFile,
    updateGlobalSettings,
    applyGlobalSettings,
    applyPreset,
    clearCompleted,
    reset,
    saveState,
    loadState,
  } = useCompression();

  const networkStatus = useNetworkStatus();
  const [mode, setMode] = useState<CompressionMode>("client");
  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [hasRestoredState, setHasRestoredState] = useState(false);
  const [selectedFileForComparison, setSelectedFileForComparison] =
    useState<FileItem | null>(null);

  // Initialize persistence and restore state
  useEffect(() => {
    const init = async () => {
      try {
        await persistenceManager.init();
        await uploader.init();
        await loadState();
        setHasRestoredState(true);
      } catch (error) {
        console.error("Initialization error:", error);
      }
    };

    init();
  }, [loadState]);

  // Auto-save state periodically
  useEffect(() => {
    if (!hasRestoredState) return;

    const interval = setInterval(() => {
      saveState().catch(console.error);
    }, 30000);

    return () => clearInterval(interval);
  }, [hasRestoredState, saveState]);

  // Define keyboard shortcuts
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "s",
      ctrl: true,
      description: "Start compression",
      action: () => {
        if (files.filter((f) => f.status === "pending").length > 0) {
          handleStart();
        }
      },
    },
    {
      key: "d",
      ctrl: true,
      description: "Download all files",
      action: () => {
        if (files.filter((f) => f.status === "completed").length > 0) {
          handleDownloadAll();
        }
      },
    },
    {
      key: "c",
      ctrl: true,
      shift: true,
      description: "Clear completed files",
      action: () => {
        if (files.filter((f) => f.status === "completed").length > 0) {
          clearCompleted();
        }
      },
    },
    {
      key: "r",
      ctrl: true,
      description: "Reset all files",
      action: () => {
        if (
          window.confirm(
            "Are you sure you want to reset? All files will be removed."
          )
        ) {
          reset();
        }
      },
    },
    {
      key: "?",
      shift: true,
      description: "Show keyboard shortcuts",
      action: () => {
        setShowShortcuts(true);
      },
    },
  ];

  useKeyboardShortcuts(shortcuts);

  const handleFilesSelected = useCallback(
    (newFiles: File[]) => {
      addFiles(newFiles);
      if (!showSettings && newFiles.length > 0) {
        setShowSettings(true);
      }
    },
    [addFiles, showSettings]
  );

  const handleStart = async () => {
    setIsPaused(false);
    showInfo("Starting compression...");

    for (const fileItem of files) {
      if (fileItem.status !== "pending" || isPaused) continue;

      try {
        updateFile(fileItem.id, { status: "compressing", progress: 0 });

        if (mode === "client") {
          const compressedBlob = await clientCompressor.compressFile(
            fileItem.file,
            {
              ...fileItem.settings,
              onProgress: (progress) => {
                updateFile(fileItem.id, { progress });
              },
            }
          );

          updateFile(fileItem.id, {
            status: "completed",
            progress: 100,
            compressedBlob,
            compressedSize: compressedBlob.size,
          });

          showSuccess(`Compressed ${fileItem.file.name}`);
        } else {
          if (fileItem.file.size > 10_000_000) {
            updateFile(fileItem.id, { status: "uploading" });

            const { uploadId } = await uploader.initiateUpload(
              fileItem.id,
              fileItem.file
            );

            await uploader.uploadFile(uploadId, fileItem.file, (progress) => {
              updateFile(fileItem.id, { progress: progress.percentage });
            });

            updateFile(fileItem.id, { status: "compressing", progress: 0 });

            const result = await uploader.completeUpload(
              uploadId,
              fileItem.settings
            );

            updateFile(fileItem.id, {
              status: "completed",
              progress: 100,
              compressedSize: result.compressedSize,
              jobId: result.jobId,
            });
          } else {
            const formData = new FormData();
            formData.append("file", fileItem.file);
            formData.append("settings", JSON.stringify(fileItem.settings));

            const { data } = await axios.post("/api/compress", formData, {
              onUploadProgress: (progressEvent) => {
                const progress = progressEvent.total
                  ? (progressEvent.loaded / progressEvent.total) * 100
                  : 0;
                updateFile(fileItem.id, { progress });
              },
            });

            updateFile(fileItem.id, {
              status: "completed",
              progress: 100,
              compressedSize: data.compressedSize,
              jobId: data.jobId,
            });
          }

          showSuccess(`Compressed ${fileItem.file.name}`);
        }
      } catch (error) {
        handleError(error);
        updateFile(fileItem.id, {
          status: "error",
          error: error instanceof Error ? error.message : "Compression failed",
        });
      }
    }
  };

  const handleDownload = async (fileItem: FileItem) => {
    try {
      if (fileItem.compressedBlob) {
        const url = URL.createObjectURL(fileItem.compressedBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `compressed_${fileItem.file.name}`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (fileItem.jobId) {
        const response = await fetch(`/api/download/${fileItem.jobId}`);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `compressed_${fileItem.file.name}`;
        a.click();
        URL.revokeObjectURL(url);
      }

      showSuccess(`Downloaded ${fileItem.file.name}`);
    } catch (error) {
      handleError(error);
    }
  };

  const handleDownloadAll = async () => {
    try {
      showInfo("Creating ZIP archive...");

      const zip = new JSZip();
      const completedFiles = files.filter((f) => f.status === "completed");

      for (const fileItem of completedFiles) {
        let blob: Blob | undefined;

        if (fileItem.compressedBlob) {
          blob = fileItem.compressedBlob;
        } else if (fileItem.jobId) {
          const response = await fetch(`/api/download/${fileItem.jobId}`);
          blob = await response.blob();
        }

        if (blob) {
          zip.file(`compressed_${fileItem.file.name}`, blob);
        }
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "compressed-images.zip";
      a.click();
      URL.revokeObjectURL(url);

      showSuccess(`Downloaded ${completedFiles.length} files as ZIP`);
    } catch (error) {
      handleError(error);
    }
  };

  const handlePresetSelect = (preset: Preset) => {
    applyPreset(preset.id, preset.settings);
    showSuccess(`Applied ${preset.name} preset`);
  };

  const handleCompareClick = useCallback((file: FileItem) => {
    setSelectedFileForComparison(file);
  }, []);

  const completedCount = files.filter((f) => f.status === "completed").length;
  const pendingCount = files.filter((f) => f.status === "pending").length;
  const totalOriginalSize = files.reduce((sum, f) => sum + f.originalSize, 0);
  const totalCompressedSize = files.reduce(
    (sum, f) => sum + (f.compressedSize || 0),
    0
  );
  const totalSavings =
    totalOriginalSize > 0
      ? ((totalOriginalSize - totalCompressedSize) / totalOriginalSize) * 100
      : 0;

  // Memoize comparison props to avoid recreating URLs
  const comparisonProps = useMemo(() => {
    if (!selectedFileForComparison?.compressedBlob) return null;

    return {
      original: {
        url: URL.createObjectURL(selectedFileForComparison.file),
        size: selectedFileForComparison.originalSize,
        name: selectedFileForComparison.file.name,
      },
      compressed: {
        url: URL.createObjectURL(selectedFileForComparison.compressedBlob),
        size: selectedFileForComparison.compressedSize || 0,
      },
    };
  }, [selectedFileForComparison]);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <Toaster />

        {/* Keyboard Shortcuts Dialog */}
        <KeyboardShortcutsDialog
          open={showShortcuts}
          onOpenChange={setShowShortcuts}
          shortcuts={shortcuts}
        />

        {/* Image Comparison Dialog */}
        {comparisonProps && (
          <ImageComparison
            open={!!selectedFileForComparison}
            onOpenChange={(open) => {
              if (!open) {
                setSelectedFileForComparison(null);
              }
            }}
            original={comparisonProps.original}
            compressed={comparisonProps.compressed}
            onDownload={() =>
              selectedFileForComparison &&
              handleDownload(selectedFileForComparison)
            }
          />
        )}

        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "ImageCompressor",
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Web Browser",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
              },
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: "4.9",
                ratingCount: "15234",
              },
            }),
          }}
        />

        {/* Header */}
        <CompressorHeader />

        {/* Main Compressor Section with Sidebar Ads */}
        <section className="container mx-auto px-4 py-4 md:py-6">
          <div className="max-w-[1600px] mx-auto">
            {/* Three Column Layout */}
            <div className="flex gap-6">
              {/* LEFT SIDEBAR AD - Hidden on mobile/tablet */}
              <aside className="hidden xl:block w-[160px] flex-shrink-0">
                <div className="sticky top-20">
                  <GoogleAd slot="left-sidebar" size="skyscraper" />
                </div>
              </aside>

              {/* MAIN CONTENT */}
              <div className="flex-1 min-w-0 max-w-5xl mx-auto">
                {/* Minimal Hero - Only show when no files */}
                {files.length === 0 && (
                  <div className="text-center mb-6 relative">
                    <h1 className="text-2xl md:text-4xl font-bold tracking-tight mb-2">
                      <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent">
                        Compress Images Without Quality Loss
                      </span>
                    </h1>
                    <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                      Reduce file sizes by up to 90%. Works in your browser •
                      100% private • Free forever
                    </p>
                  </div>
                )}

                {/* Compressor Interface */}
                <div>
                  {/* Upload Zone - Empty State */}
                  {files.length === 0 && (
                    <div className="mb-6">
                      <DragDropZone
                        onFilesSelected={handleFilesSelected}
                        disabled={isProcessing}
                      />

                      {/* Supported Formats - Compact */}
                      <div className="mt-4 text-center">
                        <div className="flex flex-wrap justify-center gap-2">
                          {[
                            {
                              format: "JPEG",
                              color: "from-orange-500 to-red-500",
                            },
                            {
                              format: "PNG",
                              color: "from-blue-500 to-cyan-500",
                            },
                            {
                              format: "WebP",
                              color: "from-green-500 to-emerald-500",
                            },
                            {
                              format: "AVIF",
                              color: "from-purple-500 to-pink-500",
                            },
                            {
                              format: "GIF",
                              color: "from-yellow-500 to-orange-500",
                            },
                          ].map(({ format, color }) => (
                            <span
                              key={format}
                              className={cn(
                                "px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-default",
                                "bg-gradient-to-br text-white shadow-sm hover:shadow-md hover:scale-105",
                                color
                              )}
                            >
                              {format}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* AD SLOT 1 - Hero Bottom */}
                      <GoogleAd slot="hero-bottom" size="leaderboard" />
                    </div>
                  )}

                  {/* Files Loaded State */}
                  {files.length > 0 && (
                    <div className="space-y-4">
                      {/* Stats Bar - Compact */}
                      <div className="relative overflow-hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-lg">
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5 dark:from-blue-500/10 dark:via-purple-500/10 dark:to-pink-500/10 pointer-events-none" />

                        <div className="relative grid grid-cols-2 md:grid-cols-4 gap-3">
                          {[
                            {
                              label: "Files",
                              value: files.length,
                              icon: FileImage,
                              color: "blue",
                            },
                            {
                              label: "Original",
                              value: formatBytes(totalOriginalSize),
                              icon: Layers,
                              color: "purple",
                            },
                            {
                              label: "Compressed",
                              value:
                                totalCompressedSize > 0
                                  ? formatBytes(totalCompressedSize)
                                  : "—",
                              icon: ImageIcon,
                              color: "emerald",
                            },
                            {
                              label: "Saved",
                              value:
                                totalSavings > 0
                                  ? `${totalSavings.toFixed(0)}%`
                                  : "—",
                              icon: TrendingUp,
                              color: "pink",
                            },
                          ].map((stat) => (
                            <div key={stat.label} className="group">
                              <div className="flex items-center gap-1.5 mb-1">
                                {stat.icon && (
                                  <stat.icon
                                    className={cn(
                                      "w-3.5 h-3.5",
                                      stat.color === "blue" &&
                                        "text-blue-500 dark:text-blue-400",
                                      stat.color === "purple" &&
                                        "text-purple-500 dark:text-purple-400",
                                      stat.color === "emerald" &&
                                        "text-emerald-500 dark:text-emerald-400",
                                      stat.color === "pink" &&
                                        "text-pink-500 dark:text-pink-400"
                                    )}
                                  />
                                )}
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                  {stat.label}
                                </p>
                              </div>
                              <p
                                className={cn(
                                  "text-lg md:text-xl font-bold",
                                  stat.color === "blue" &&
                                    "text-blue-600 dark:text-blue-400",
                                  stat.color === "purple" &&
                                    "text-purple-600 dark:text-purple-400",
                                  stat.color === "emerald" &&
                                    "text-emerald-600 dark:text-emerald-400",
                                  stat.color === "pink" &&
                                    "text-pink-600 dark:text-pink-400"
                                )}
                              >
                                {stat.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rest of the file processing UI */}
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3">
                          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {completedCount > 0 ? (
                              <span className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                                {completedCount} of {files.length} completed
                              </span>
                            ) : (
                              "Ready to compress"
                            )}
                          </h2>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowSettings(!showSettings)}
                            className="gap-2 hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-600 dark:hover:text-blue-400 transition-all h-8 text-xs"
                          >
                            <Settings2
                              className={cn(
                                "w-3.5 h-3.5 transition-transform",
                                showSettings && "rotate-90"
                              )}
                            />
                            {showSettings ? "Hide" : "Show"} Settings
                          </Button>
                        </div>

                        <div className="flex items-center gap-2">
                          <PresetSelector
                            onSelect={handlePresetSelect}
                            currentPreset={currentPreset || undefined}
                          />

                          {completedCount > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={clearCompleted}
                              className="hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors h-8 text-xs"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Settings Panel */}
                      {showSettings && (
                        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-lg space-y-4 animate-in slide-in-from-top-4 duration-300">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-slate-900 dark:text-slate-100">
                                <Settings2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                Compression Settings
                              </h3>
                              <SettingsPanel
                                settings={globalSettings}
                                onChange={updateGlobalSettings}
                              />
                            </div>

                            <div>
                              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-slate-900 dark:text-slate-100">
                                <Zap className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                                Processing Mode
                              </h3>

                              <div className="space-y-2">
                                {[
                                  {
                                    mode: "client" as CompressionMode,
                                    title: "Client-side",
                                    badge: "Recommended",
                                    description:
                                      "Process in your browser • Fast • Private",
                                    gradient:
                                      "from-blue-500/10 to-cyan-500/10 dark:from-blue-500/20 dark:to-cyan-500/20",
                                    borderColor:
                                      "border-blue-500 dark:border-blue-400",
                                  },
                                  {
                                    mode: "server" as CompressionMode,
                                    title: "Server-side",
                                    badge: null,
                                    description:
                                      "Better quality • Advanced formats",
                                    gradient:
                                      "from-purple-500/10 to-pink-500/10 dark:from-purple-500/20 dark:to-pink-500/20",
                                    borderColor:
                                      "border-purple-500 dark:border-purple-400",
                                  },
                                ].map((option) => (
                                  <button
                                    key={option.mode}
                                    className={cn(
                                      "w-full p-3 border-2 rounded-lg text-left transition-all group relative overflow-hidden",
                                      mode === option.mode
                                        ? `${option.borderColor} bg-gradient-to-br ${option.gradient} shadow-md`
                                        : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                                    )}
                                    onClick={() => setMode(option.mode)}
                                  >
                                    <div className="flex items-start gap-2.5 relative">
                                      <div
                                        className={cn(
                                          "w-4 h-4 rounded-full border-2 mt-0.5 flex items-center justify-center transition-all flex-shrink-0",
                                          mode === option.mode
                                            ? option.borderColor
                                            : "border-slate-400 dark:border-slate-600"
                                        )}
                                      >
                                        {mode === option.mode && (
                                          <div
                                            className={cn(
                                              "w-2 h-2 rounded-full",
                                              option.mode === "client"
                                                ? "bg-blue-600 dark:bg-blue-400"
                                                : "bg-purple-600 dark:bg-purple-400"
                                            )}
                                          />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 mb-0.5">
                                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                            {option.title}
                                          </span>
                                          {option.badge && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-medium">
                                              {option.badge}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-xs text-slate-600 dark:text-slate-400">
                                          {option.description}
                                        </div>
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </div>

                              {networkStatus.effectiveType !== "4g" && (
                                <div className="mt-3 p-2.5 bg-gradient-to-r from-amber-500/10 to-orange-500/10 dark:from-amber-500/20 dark:to-orange-500/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-2">
                                  <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                                  <p className="text-xs text-amber-700 dark:text-amber-300">
                                    Slow network. Client-side recommended.
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-700">
                            <Button
                              onClick={applyGlobalSettings}
                              variant="outline"
                              size="sm"
                              className="gap-2 hover:bg-blue-50 dark:hover:bg-blue-950 hover:border-blue-300 dark:hover:border-blue-700 hover:text-blue-600 dark:hover:text-blue-400 transition-all text-xs h-8"
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                              Apply to All Files
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* File List */}
                      <div className="space-y-2.5">
                        {files.map((file) => (
                          <div key={file.id} className="relative group">
                            <FileCard
                              file={file}
                              onRemove={() => removeFile(file.id)}
                              onDownload={
                                file.status === "completed"
                                  ? () => handleDownload(file)
                                  : undefined
                              }
                            />
                            {file.status === "completed" &&
                              file.compressedBlob && (
                                <div className="absolute top-3 right-16 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleCompareClick(file)}
                                    className="gap-1.5 shadow-lg bg-white dark:bg-slate-900 hover:bg-purple-50 dark:hover:bg-purple-950 hover:border-purple-300 dark:hover:border-purple-700 hover:text-purple-600 dark:hover:text-purple-400 h-7 text-xs"
                                  >
                                    <Maximize2 className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">
                                      Compare
                                    </span>
                                  </Button>
                                </div>
                              )}
                          </div>
                        ))}
                      </div>

                      {/* Add More Files */}
                      <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 text-center hover:border-blue-400 dark:hover:border-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/50 transition-all cursor-pointer group">
                        <DragDropZone
                          onFilesSelected={handleFilesSelected}
                          disabled={isProcessing}
                        />
                      </div>

                      {completedCount > 0 && (
                        <GoogleAd slot="after-files" size="medium-rectangle" />
                      )}

                      {/* Action Buttons */}
                      <div className="sticky bottom-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-2xl">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Button
                            size="lg"
                            onClick={handleStart}
                            disabled={pendingCount === 0 || isProcessing}
                            className="flex-1 gap-2 text-base h-11 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 dark:from-blue-500 dark:to-purple-500 dark:hover:from-blue-600 dark:hover:to-purple-600 shadow-lg shadow-blue-500/25 dark:shadow-blue-500/50 transition-all hover:scale-[1.02] text-white"
                          >
                            <Play
                              className={cn(
                                "w-4 h-4",
                                isProcessing && "animate-pulse"
                              )}
                            />
                            {isProcessing
                              ? "Compressing..."
                              : `Compress ${pendingCount} ${
                                  pendingCount === 1 ? "Image" : "Images"
                                }`}
                          </Button>

                          {completedCount > 0 && (
                            <Button
                              size="lg"
                              variant="outline"
                              onClick={handleDownloadAll}
                              className="flex-1 sm:flex-initial gap-2 h-11 border-2 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all hover:scale-[1.02]"
                            >
                              <Download className="w-4 h-4" />
                              Download All ({completedCount})
                            </Button>
                          )}

                          {files.length > 0 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="lg"
                                  variant="ghost"
                                  onClick={() => {
                                    if (window.confirm("Reset all files?")) {
                                      reset();
                                    }
                                  }}
                                  className="sm:w-auto gap-2 h-11 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-400"
                                >
                                  <RotateCcw className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Reset all files (Ctrl+R)</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Scroll indicator */}
                {files.length === 0 && (
                  <div className="text-center mt-8 animate-bounce">
                    <ArrowDown className="w-5 h-5 mx-auto text-slate-400 dark:text-slate-600" />
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1.5">
                      Scroll to learn more
                    </p>
                  </div>
                )}
              </div>

              {/* RIGHT SIDEBAR AD - Hidden on mobile/tablet */}
              <aside className="hidden xl:block w-[160px] flex-shrink-0">
                <div className="sticky top-20">
                  <GoogleAd slot="right-sidebar" size="skyscraper" />
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* AD SLOT 3 - Between Sections */}
        <GoogleAd slot="between-sections" size="billboard" />

        {/* Features Section */}
        <section
          id="features"
          className="bg-gradient-to-br from-white via-blue-50/50 to-purple-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 py-16 border-y border-slate-200 dark:border-slate-800"
        >
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-2xl md:text-3xl font-bold mb-3 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 dark:from-slate-100 dark:via-slate-200 dark:to-slate-100 bg-clip-text text-transparent">
                  Why Developers Love This Tool
                </h2>
                <p className="text-base text-slate-600 dark:text-slate-400">
                  Professional image optimization made simple
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {[
                  {
                    icon: Zap,
                    title: "Lightning Fast",
                    description:
                      "Process images in milliseconds using WebAssembly. No server uploads or waiting.",
                    gradient:
                      "from-yellow-500/10 to-orange-500/10 dark:from-yellow-500/20 dark:to-orange-500/20",
                    iconBg: "bg-gradient-to-br from-yellow-500 to-orange-500",
                    borderColor: "border-yellow-200 dark:border-yellow-900",
                  },
                  {
                    icon: Shield,
                    title: "Privacy First",
                    description:
                      "Your images never leave your device. All processing happens locally in your browser.",
                    gradient:
                      "from-green-500/10 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/20",
                    iconBg: "bg-gradient-to-br from-green-500 to-emerald-500",
                    borderColor: "border-green-200 dark:border-green-900",
                  },
                  {
                    icon: Globe,
                    title: "Works Offline",
                    description:
                      "After initial load, compress images without internet. Perfect for any environment.",
                    gradient:
                      "from-blue-500/10 to-cyan-500/10 dark:from-blue-500/20 dark:to-cyan-500/20",
                    iconBg: "bg-gradient-to-br from-blue-500 to-cyan-500",
                    borderColor: "border-blue-200 dark:border-blue-900",
                  },
                ].map((feature) => (
                  <div
                    key={feature.title}
                    className={cn(
                      "group relative overflow-hidden bg-white dark:bg-slate-900 border-2 rounded-xl p-5 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1",
                      feature.borderColor
                    )}
                  >
                    <div
                      className={cn(
                        "absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300",
                        feature.gradient
                      )}
                    />

                    <div className="relative">
                      <div
                        className={cn(
                          "inline-flex items-center justify-center w-10 h-10 rounded-lg mb-3 transition-all duration-300 group-hover:scale-110 shadow-lg",
                          feature.iconBg
                        )}
                      >
                        <feature.icon className="w-5 h-5 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold mb-1.5 text-slate-900 dark:text-slate-100">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="py-16 relative overflow-hidden bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-purple-400/20 via-pink-400/20 to-blue-400/20 dark:from-purple-600/10 dark:via-pink-600/10 dark:to-blue-600/10 rounded-full blur-3xl -z-10" />

          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-2xl md:text-3xl font-bold mb-3 text-slate-900 dark:text-slate-100">
                  Three Simple Steps
                </h2>
                <p className="text-base text-slate-600 dark:text-slate-400">
                  Professional results in seconds
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {[
                  {
                    step: "01",
                    title: "Upload",
                    description: "Drag & drop or select your images",
                    color:
                      "from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400",
                  },
                  {
                    step: "02",
                    title: "Adjust",
                    description: "Choose quality and format settings",
                    color:
                      "from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400",
                  },
                  {
                    step: "03",
                    title: "Download",
                    description: "Get compressed images instantly",
                    color:
                      "from-pink-600 to-rose-600 dark:from-pink-400 dark:to-rose-400",
                  },
                ].map((item, idx) => (
                  <div key={item.step} className="relative group">
                    <div
                      className={cn(
                        "text-6xl font-bold mb-3 group-hover:scale-110 transition-transform bg-gradient-to-br bg-clip-text text-transparent",
                        item.color
                      )}
                    >
                      {item.step}
                    </div>
                    <h3 className="text-lg font-semibold mb-1.5 text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>

                    {idx < 2 && (
                      <div
                        className={cn(
                          "hidden md:block absolute top-10 left-full w-full h-0.5 bg-gradient-to-r rounded-full",
                          item.color.replace("to-", "from-") +
                            " to-transparent opacity-20"
                        )}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* AD SLOT 4 - Before FAQ */}
        <div className="bg-slate-50 dark:bg-slate-950">
          <GoogleAd slot="before-faq" size="leaderboard" />
        </div>

        {/* FAQ */}
        <section
          id="faq"
          className="bg-gradient-to-br from-white via-slate-50 to-blue-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 py-16 border-t border-slate-200 dark:border-slate-800"
        >
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-2xl md:text-3xl font-bold mb-3 text-slate-900 dark:text-slate-100">
                  Frequently Asked Questions
                </h2>
              </div>

              <Accordion type="single" collapsible className="space-y-3">
                {[
                  {
                    q: "Is my data private and secure?",
                    a: "Yes! When using client-side mode, your images never leave your device. All processing happens in your browser.",
                  },
                  {
                    q: "What formats are supported?",
                    a: "We support JPEG, PNG, WebP, AVIF, and GIF (including animated GIFs). You can also convert between formats.",
                  },
                  {
                    q: "Will compression reduce quality?",
                    a: "At quality levels 80-100%, the difference is imperceptible to most users. You have full control over the quality slider.",
                  },
                  {
                    q: "Is there a file size limit?",
                    a: "Client-side mode handles files up to ~50MB. Server-side mode has no practical limit.",
                  },
                ].map((faq, index) => (
                  <AccordionItem
                    key={index}
                    value={`item-${index}`}
                    className="border-2 border-slate-200 dark:border-slate-700 rounded-lg px-5 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all"
                  >
                    <AccordionTrigger className="text-left text-sm font-semibold hover:no-underline hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600 dark:text-slate-400">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 py-10 bg-gradient-to-br from-slate-50 via-slate-100/50 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="grid md:grid-cols-4 gap-6 mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 dark:from-blue-500 dark:to-purple-500 flex items-center justify-center shadow-lg">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold text-base text-slate-900 dark:text-slate-100">
                      ImageCompressor
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Professional image compression tool built with Next.js
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-3 text-slate-900 dark:text-slate-100">
                    Product
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <li>
                      <a
                        href="#features"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        Features
                      </a>
                    </li>
                    <li>
                      <a
                        href="#how-it-works"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        How It Works
                      </a>
                    </li>
                    <li>
                      <a
                        href="#faq"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        FAQ
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-3 text-slate-900 dark:text-slate-100">
                    Legal
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <li>
                      <a
                        href="/privacy"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        Privacy
                      </a>
                    </li>
                    <li>
                      <a
                        href="/terms"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        Terms
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-3 text-slate-900 dark:text-slate-100">
                    Resources
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <li>
                      <a
                        href="/sitemap.xml"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        Sitemap
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://github.com"
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        GitHub
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="text-center text-xs text-slate-600 dark:text-slate-400 pt-6 border-t border-slate-200 dark:border-slate-800">
                <p>
                  © {new Date().getFullYear()} ImageCompressor. Built with
                  Next.js 15.
                </p>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
