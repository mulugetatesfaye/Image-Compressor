import { NextRequest, NextResponse } from 'next/server';
import { readFile, readdir } from 'fs/promises';
import path from 'path';
import { ensureUploadDirectories, OUTPUT_DIR } from '@/lib/ensureDirectories';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    // Ensure directories exist
    await ensureUploadDirectories();

    // Await params in Next.js 15
    const { jobId } = await context.params;

    // Find file (we don't know extension)
    const files = await readdir(OUTPUT_DIR);
    const matchingFile = files.find((f) => f.startsWith(jobId));

    if (!matchingFile) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const filePath = path.join(OUTPUT_DIR, matchingFile);
    const fileBuffer = await readFile(filePath);
    const ext = path.extname(matchingFile).slice(1);

    const mimeTypes: Record<string, string> = {
      jpeg: 'image/jpeg',
      jpg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      avif: 'image/avif',
      gif: 'image/gif',
    };

    const mimeType = mimeTypes[ext] || 'application/octet-stream';

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename="compressed.${ext}"`,
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Download failed' }, 
      { status: 500 }
    );
  }
}