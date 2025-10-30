import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile } from 'fs/promises';
import path from 'path';
import { ensureUploadDirectories, UPLOAD_DIR } from '@/lib/ensureDirectories';

export async function PUT(request: NextRequest) {
  try {
    // Ensure directories exist
    await ensureUploadDirectories();

    const formData = await request.formData();
    const uploadId = formData.get('uploadId') as string;
    const chunkIndex = parseInt(formData.get('chunkIndex') as string);
    const chunk = formData.get('chunk') as Blob;

    if (!uploadId || chunkIndex === undefined || !chunk) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Load session
    const sessionPath = path.join(UPLOAD_DIR, `${uploadId}.json`);
    const sessionData = await readFile(sessionPath, 'utf-8');
    const session = JSON.parse(sessionData);

    // Save chunk
    const chunkPath = path.join(UPLOAD_DIR, `${uploadId}_chunk_${chunkIndex}`);
    const buffer = Buffer.from(await chunk.arrayBuffer());
    await writeFile(chunkPath, buffer);

    // Update session
    if (!session.uploadedChunks.includes(chunkIndex)) {
      session.uploadedChunks.push(chunkIndex);
      session.uploadedChunks.sort((a: number, b: number) => a - b);
      await writeFile(sessionPath, JSON.stringify(session));
    }

    return NextResponse.json({
      success: true,
      uploadedChunks: session.uploadedChunks.length,
      totalChunks: session.totalChunks,
    });
  } catch (error) {
    console.error('Chunk upload error:', error);
    return NextResponse.json(
      { error: 'Chunk upload failed' },
      { status: 500 }
    );
  }
}