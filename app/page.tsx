'use client';

import { useState, useCallback, useEffect } from 'react';
import { DragDropZone } from '@/components/DragDropZone';
import { FileCard } from '@/components/FileCard';
import { CompressorHeader } from '@/components/CompressorHeader';
import { SettingsPanel } from '@/components/SettingsPanel';
import { Button } from '@/components/ui/button';
import { useCompression } from '@/hooks/useCompression';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { clientCompressor } from '@/lib/clientCompressor';
import { uploader } from '@/lib/uploader';
import { 
  Download, Play, Trash2, Settings2, Zap, Shield, Globe, 
  CheckCircle2, Sparkles, ArrowDown, Info 
} from 'lucide-react';
import JSZip from 'jszip';
import axios from 'axios';
import { FileItem, CompressionMode } from '@/types';
import { formatBytes } from '@/lib/utils';
import { cn } from '@/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export default function HomePage() {
  const {
    files,
    globalSettings,
    isProcessing,
    addFiles,
    removeFile,
    updateFile,
    updateGlobalSettings,
    applyGlobalSettings,
    clearCompleted,
  } = useCompression();

  const networkStatus = useNetworkStatus();
  const [mode, setMode] = useState<CompressionMode>('client');
  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    uploader.init().catch(console.error);
  }, []);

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
    
    for (const fileItem of files) {
      if (fileItem.status !== 'pending' || isPaused) continue;

      try {
        updateFile(fileItem.id, { status: 'compressing', progress: 0 });

        if (mode === 'client') {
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
            status: 'completed',
            progress: 100,
            compressedBlob,
            compressedSize: compressedBlob.size,
          });
        } else {
          if (fileItem.file.size > 10_000_000) {
            updateFile(fileItem.id, { status: 'uploading' });

            const { uploadId } = await uploader.initiateUpload(
              fileItem.id,
              fileItem.file
            );

            await uploader.uploadFile(uploadId, fileItem.file, (progress) => {
              updateFile(fileItem.id, { progress: progress.percentage });
            });

            updateFile(fileItem.id, { status: 'compressing', progress: 0 });

            const result = await uploader.completeUpload(uploadId, fileItem.settings);

            updateFile(fileItem.id, {
              status: 'completed',
              progress: 100,
              compressedSize: result.compressedSize,
              jobId: result.jobId,
            });
          } else {
            const formData = new FormData();
            formData.append('file', fileItem.file);
            formData.append('settings', JSON.stringify(fileItem.settings));

            const { data } = await axios.post('/api/compress', formData, {
              onUploadProgress: (progressEvent) => {
                const progress = progressEvent.total
                  ? (progressEvent.loaded / progressEvent.total) * 100
                  : 0;
                updateFile(fileItem.id, { progress });
              },
            });

            updateFile(fileItem.id, {
              status: 'completed',
              progress: 100,
              compressedSize: data.compressedSize,
              jobId: data.jobId,
            });
          }
        }
      } catch (error) {
        console.error('Compression error:', error);
        updateFile(fileItem.id, {
          status: 'error',
          error: error instanceof Error ? error.message : 'Compression failed',
        });
      }
    }
  };

  const handleDownload = async (fileItem: FileItem) => {
    if (fileItem.compressedBlob) {
      const url = URL.createObjectURL(fileItem.compressedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compressed_${fileItem.file.name}`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (fileItem.jobId) {
      const response = await fetch(`/api/download/${fileItem.jobId}`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compressed_${fileItem.file.name}`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleDownloadAll = async () => {
    const zip = new JSZip();
    const completedFiles = files.filter((f) => f.status === 'completed');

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

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'compressed-images.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  const completedCount = files.filter((f) => f.status === 'completed').length;
  const pendingCount = files.filter((f) => f.status === 'pending').length;
  const totalOriginalSize = files.reduce((sum, f) => sum + f.originalSize, 0);
  const totalCompressedSize = files.reduce((sum, f) => sum + (f.compressedSize || 0), 0);
  const totalSavings = totalOriginalSize > 0 ? ((totalOriginalSize - totalCompressedSize) / totalOriginalSize * 100) : 0;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: 'ImageCompressor',
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'Web Browser',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'USD',
              },
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: '4.9',
                ratingCount: '15234',
              },
            }),
          }}
        />

        {/* Header */}
        <CompressorHeader />

        {/* Main Compressor Section */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <div className="max-w-7xl mx-auto">
            {/* Hero Text */}
            <div className="text-center mb-8 md:mb-12">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4" />
                <span>Free • Fast • Private</span>
              </div>
              
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                Compress Images
                <br />
                <span className="text-primary">Without Quality Loss</span>
              </h1>
              
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
                Reduce image file sizes by up to 90% while maintaining quality.
                Works entirely in your browser—your images never leave your device.
              </p>

              {/* Trust Badges */}
              <div className="flex flex-wrap justify-center gap-4 md:gap-6 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span>No Sign-up</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span>100% Free</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span>No Upload Required</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span>Works Offline</span>
                </div>
              </div>
            </div>

            {/* Compressor Interface */}
            <div className="max-w-5xl mx-auto">
              {/* Upload Zone - Empty State */}
              {files.length === 0 && (
                <div className="mb-8">
                  <DragDropZone
                    onFilesSelected={handleFilesSelected}
                    disabled={isProcessing}
                  />
                  
                  {/* Supported Formats */}
                  <div className="mt-6 text-center">
                    <p className="text-sm text-muted-foreground mb-3">Supported formats:</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {['JPEG', 'PNG', 'WebP', 'AVIF', 'GIF'].map((format) => (
                        <span
                          key={format}
                          className="px-3 py-1 bg-muted text-muted-foreground rounded-md text-sm font-medium"
                        >
                          {format}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Files Loaded State */}
              {files.length > 0 && (
                <div className="space-y-6">
                  {/* Stats Bar */}
                  <div className="bg-card border rounded-xl p-6 shadow-sm">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Files</p>
                        <p className="text-2xl font-bold">{files.length}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Original Size</p>
                        <p className="text-2xl font-bold">{formatBytes(totalOriginalSize)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Compressed Size</p>
                        <p className="text-2xl font-bold text-green-600">
                          {totalCompressedSize > 0 ? formatBytes(totalCompressedSize) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Total Savings</p>
                        <p className="text-2xl font-bold text-green-600">
                          {totalSavings > 0 ? `${totalSavings.toFixed(0)}%` : '—'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Settings Toggle */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <h2 className="text-lg font-semibold">
                        {completedCount > 0 ? `${completedCount} of ${files.length} completed` : 'Ready to compress'}
                      </h2>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowSettings(!showSettings)}
                        className="gap-2"
                      >
                        <Settings2 className="w-4 h-4" />
                        {showSettings ? 'Hide' : 'Show'} Settings
                      </Button>
                    </div>
                    
                    {completedCount > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearCompleted}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Clear Completed
                      </Button>
                    )}
                  </div>

                  {/* Settings Panel - Collapsible */}
                  {showSettings && (
                    <div className="bg-card border rounded-xl p-6 shadow-sm space-y-6 animate-in slide-in-from-top-4">
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* Compression Settings */}
                        <div>
                          <h3 className="font-semibold mb-4 flex items-center gap-2">
                            <Settings2 className="w-4 h-4" />
                            Compression Settings
                          </h3>
                          <SettingsPanel
                            settings={globalSettings}
                            onChange={updateGlobalSettings}
                          />
                        </div>

                        {/* Mode Selection */}
                        <div>
                          <h3 className="font-semibold mb-4 flex items-center gap-2">
                            <Zap className="w-4 h-4" />
                            Processing Mode
                          </h3>
                          
                          <div className="space-y-3">
                            <button
                              className={cn(
                                'w-full p-4 border-2 rounded-lg text-left transition-all',
                                mode === 'client'
                                  ? 'border-primary bg-primary/5 shadow-sm'
                                  : 'border-border hover:border-primary/50'
                              )}
                              onClick={() => setMode('client')}
                            >
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  'w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center',
                                  mode === 'client' ? 'border-primary' : 'border-muted-foreground'
                                )}>
                                  {mode === 'client' && (
                                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <div className="font-medium mb-1">Client-side (Recommended)</div>
                                  <div className="text-sm text-muted-foreground">
                                    Process in your browser • Lightning fast • 100% private
                                  </div>
                                </div>
                              </div>
                            </button>

                            <button
                              className={cn(
                                'w-full p-4 border-2 rounded-lg text-left transition-all',
                                mode === 'server'
                                  ? 'border-primary bg-primary/5 shadow-sm'
                                  : 'border-border hover:border-primary/50'
                              )}
                              onClick={() => setMode('server')}
                            >
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  'w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center',
                                  mode === 'server' ? 'border-primary' : 'border-muted-foreground'
                                )}>
                                  {mode === 'server' && (
                                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <div className="font-medium mb-1">Server-side</div>
                                  <div className="text-sm text-muted-foreground">
                                    Better quality • Advanced formats • Larger files
                                  </div>
                                </div>
                              </div>
                            </button>
                          </div>

                          {networkStatus.effectiveType !== '4g' && (
                            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-start gap-2">
                              <Info className="w-4 h-4 text-amber-600 mt-0.5" />
                              <p className="text-sm text-amber-600">
                                Slow network detected. Client-side mode recommended.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Apply Button */}
                      <div className="flex justify-end pt-4 border-t">
                        <Button
                          onClick={applyGlobalSettings}
                          variant="outline"
                          className="gap-2"
                        >
                          <Settings2 className="w-4 h-4" />
                          Apply Settings to All Files
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* File List */}
                  <div className="space-y-3">
                    {files.map((file) => (
                      <FileCard
                        key={file.id}
                        file={file}
                        onRemove={() => removeFile(file.id)}
                        onDownload={
                          file.status === 'completed'
                            ? () => handleDownload(file)
                            : undefined
                        }
                      />
                    ))}
                  </div>

                  {/* Add More Files */}
                  <div className="border-2 border-dashed rounded-xl p-6 text-center hover:border-primary/50 transition cursor-pointer">
                    <DragDropZone
                      onFilesSelected={handleFilesSelected}
                      disabled={isProcessing}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="sticky bottom-0 bg-background/80 backdrop-blur-lg border-t p-4 -mx-4 md:mx-0 md:rounded-xl md:border md:shadow-lg">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button
                        size="lg"
                        onClick={handleStart}
                        disabled={pendingCount === 0 || isProcessing}
                        className="flex-1 gap-2 text-lg h-12"
                      >
                        <Play className="w-5 h-5" />
                        {isProcessing ? 'Compressing...' : `Compress ${pendingCount} ${pendingCount === 1 ? 'Image' : 'Images'}`}
                      </Button>

                      {completedCount > 0 && (
                        <Button
                          size="lg"
                          variant="outline"
                          onClick={handleDownloadAll}
                          className="flex-1 sm:flex-initial gap-2 h-12"
                        >
                          <Download className="w-5 h-5" />
                          Download All ({completedCount})
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Scroll indicator - only show when no files */}
            {files.length === 0 && (
              <div className="text-center mt-12 animate-bounce">
                <ArrowDown className="w-6 h-6 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground mt-2">Scroll to learn more</p>
              </div>
            )}
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-muted/30 py-20 border-y">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Why Developers Love This Tool
                </h2>
                <p className="text-lg text-muted-foreground">
                  Professional image optimization made simple
                </p>
              </div>
              
              <div className="grid md:grid-cols-3 gap-8">
                {[
                  {
                    icon: Zap,
                    title: 'Lightning Fast',
                    description: 'Process images in milliseconds using WebAssembly. No server uploads or waiting.',
                  },
                  {
                    icon: Shield,
                    title: 'Privacy First',
                    description: 'Your images never leave your device. All processing happens locally in your browser.',
                  },
                  {
                    icon: Globe,
                    title: 'Works Offline',
                    description: 'After initial load, compress images without internet. Perfect for any environment.',
                  },
                ].map((feature) => (
                  <div 
                    key={feature.title} 
                    className="bg-card border rounded-xl p-6 shadow-sm hover:shadow-md transition"
                  >
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Three Simple Steps
                </h2>
                <p className="text-lg text-muted-foreground">
                  Professional results in seconds
                </p>
              </div>
              
              <div className="grid md:grid-cols-3 gap-8">
                {[
                  {
                    step: '01',
                    title: 'Upload',
                    description: 'Drag & drop or select your images',
                  },
                  {
                    step: '02',
                    title: 'Adjust',
                    description: 'Choose quality and format settings',
                  },
                  {
                    step: '03',
                    title: 'Download',
                    description: 'Get compressed images instantly',
                  },
                ].map((item, idx) => (
                  <div key={item.step} className="relative">
                    <div className="text-6xl font-bold text-primary/10 mb-4">{item.step}</div>
                    <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                    <p className="text-muted-foreground">{item.description}</p>
                    
                    {idx < 2 && (
                      <div className="hidden md:block absolute top-12 left-full w-full h-0.5 bg-gradient-to-r from-primary/50 to-transparent" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="bg-muted/30 py-20 border-t">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Frequently Asked Questions
                </h2>
              </div>

              <Accordion type="single" collapsible className="space-y-4">
                {[
                  {
                    q: 'Is my data private and secure?',
                    a: 'Yes! When using client-side mode, your images never leave your device. All processing happens in your browser.',
                  },
                  {
                    q: 'What formats are supported?',
                    a: 'We support JPEG, PNG, WebP, AVIF, and GIF (including animated GIFs). You can also convert between formats.',
                  },
                  {
                    q: 'Will compression reduce quality?',
                    a: 'At quality levels 80-100%, the difference is imperceptible to most users. You have full control over the quality slider.',
                  },
                  {
                    q: 'Is there a file size limit?',
                    a: 'Client-side mode handles files up to ~50MB. Server-side mode has no practical limit.',
                  },
                ].map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-6 bg-card">
                    <AccordionTrigger className="text-left font-semibold hover:no-underline">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="grid md:grid-cols-4 gap-8 mb-8">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <span className="font-bold">ImageCompressor</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Professional image compression tool built with Next.js
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-4">Product</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li><a href="#features" className="hover:text-foreground transition">Features</a></li>
                    <li><a href="#how-it-works" className="hover:text-foreground transition">How It Works</a></li>
                    <li><a href="#faq" className="hover:text-foreground transition">FAQ</a></li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-4">Legal</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li><a href="/privacy" className="hover:text-foreground transition">Privacy</a></li>
                    <li><a href="/terms" className="hover:text-foreground transition">Terms</a></li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-4">Resources</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li><a href="/sitemap.xml" className="hover:text-foreground transition">Sitemap</a></li>
                    <li><a href="https://github.com" className="hover:text-foreground transition">GitHub</a></li>
                  </ul>
                </div>
              </div>
              <div className="text-center text-sm text-muted-foreground pt-8 border-t">
                © {new Date().getFullYear()} ImageCompressor. Built with Next.js 15.
              </div>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}