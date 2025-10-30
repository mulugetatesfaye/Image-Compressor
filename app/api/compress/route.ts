import { NextRequest, NextResponse } from 'next/server';
import { serverCompressor } from '@/lib/serverCompressor';
import { validateFile } from '@/lib/validation';
import { generateId } from '@/lib/utils';
import { writeFile } from 'fs/promises';
import path from 'path';
import { CompressionSettings } from '@/types';
import { ensureUploadDirectories, OUTPUT_DIR } from '@/lib/ensureDirectories';

export async function POST(request: NextRequest) {
  try {
    // Ensure directories exist
    await ensureUploadDirectories();

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const settingsJson = formData.get('settings') as string;
    const settings: CompressionSettings = JSON.parse(settingsJson);

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate
    const validation = validateFile(file);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Convert to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Compress
    const result = await serverCompressor.compress(buffer, settings);

    // Save
    const jobId = generateId();
    const outputPath = path.join(OUTPUT_DIR, `${jobId}.${result.format}`);
    await writeFile(outputPath, result.buffer);

    return NextResponse.json({
      jobId,
      originalSize: file.size,
      compressedSize: result.size,
      format: result.format,
      width: result.width,
      height: result.height,
      downloadUrl: `/api/download/${jobId}`,
    });
  } catch (error) {
    console.error('Compression error:', error);
    return NextResponse.json(
      { error: 'Compression failed' },
      { status: 500 }
    );
  }
}