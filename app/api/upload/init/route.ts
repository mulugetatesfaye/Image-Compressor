import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { generateId } from '@/lib/utils';
import { writeFile } from 'fs/promises';
import path from 'path';
import { ensureUploadDirectories, UPLOAD_DIR } from '@/lib/ensureDirectories';

export async function POST(request: NextRequest) {
  try {
    // Ensure directories exist
    await ensureUploadDirectories();

    const { userId } = await auth();
    const body = await request.json();
    const { fileId, fileName, fileSize, mimeType, totalChunks } = body;

    // Validation
    if (!fileId || !fileName || !fileSize) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate upload session
    const uploadId = generateId();

    // Create upload session metadata
    const sessionPath = path.join(UPLOAD_DIR, `${uploadId}.json`);
    const session = {
      uploadId,
      fileId,
      fileName,
      fileSize,
      mimeType,
      totalChunks,
      uploadedChunks: [],
      userId,
      createdAt: Date.now(),
    };

    await writeFile(sessionPath, JSON.stringify(session));

    return NextResponse.json({
      uploadId,
      chunkSize: 1024 * 1024 * 2, // 2MB
      totalChunks,
    });
  } catch (error) {
    console.error('Upload init error:', error);
    return NextResponse.json(
      { error: 'Upload initialization failed' },
      { status: 500 }
    );
  }
}