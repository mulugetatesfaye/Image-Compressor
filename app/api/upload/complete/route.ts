import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile, unlink } from 'fs/promises';
import path from 'path';
import { generateId } from '@/lib/utils';
import { serverCompressor } from '@/lib/serverCompressor';
import { CompressionSettings } from '@/types';
import { ensureUploadDirectories, UPLOAD_DIR, OUTPUT_DIR } from '@/lib/ensureDirectories';

export async function POST(request: NextRequest) {
  try {
    // Ensure directories exist
    await ensureUploadDirectories();

    const { uploadId, settings }: { uploadId: string; settings: CompressionSettings } = await request.json();

    // Load session
    const sessionPath = path.join(UPLOAD_DIR, `${uploadId}.json`);
    const sessionData = await readFile(sessionPath, 'utf-8');
    const session = JSON.parse(sessionData);

    // Verify all chunks uploaded
    if (session.uploadedChunks.length !== session.totalChunks) {
      return NextResponse.json(
        { error: 'Upload incomplete' },
        { status: 400 }
      );
    }

    // Reassemble file
    const chunks: Buffer[] = [];
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(UPLOAD_DIR, `${uploadId}_chunk_${i}`);
      const chunkData = await readFile(chunkPath);
      chunks.push(chunkData);
    }
    const fileBuffer = Buffer.concat(chunks);

    // Compress
    const jobId = generateId();
    const result = await serverCompressor.compress(fileBuffer, settings);

    // Save compressed file
    const outputPath = path.join(OUTPUT_DIR, `${jobId}.${result.format}`);
    await writeFile(outputPath, result.buffer);

    // Cleanup
    await unlink(sessionPath).catch(() => {});
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(UPLOAD_DIR, `${uploadId}_chunk_${i}`);
      await unlink(chunkPath).catch(() => {});
    }

    return NextResponse.json({
      jobId,
      originalSize: session.fileSize,
      compressedSize: result.size,
      format: result.format,
      width: result.width,
      height: result.height,
    });
  } catch (error) {
    console.error('Upload complete error:', error);
    return NextResponse.json(
      { error: 'Compression failed' },
      { status: 500 }
    );
  }
}