/*
 * SUPABASE SETUP REQUIRED BEFORE FIRST USE
 * ─────────────────────────────────────────
 * 1. Go to your Supabase dashboard → Storage → New bucket
 *    Name: documents   |   Public: YES (or NO — private also works with service role key)
 *
 * 2. If you see "Bucket not found" errors, the bucket doesn't exist yet.
 *    Run this SQL in the Supabase SQL Editor to create it programmatically:
 *      INSERT INTO storage.buckets (id, name, public)
 *      VALUES ('documents', 'documents', true)
 *      ON CONFLICT (id) DO NOTHING;
 *
 * 3. Ensure SUPABASE_SERVICE_ROLE_KEY is set in .env.local (not the anon key).
 *    The service role key bypasses RLS and is required for Storage uploads from
 *    a server-side route.
 */

import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { createServerSupabaseClient } from '@/lib/supabase';
import { extractText } from '@/lib/extractor';
import { chunkText } from '@/lib/chunker';
import { getEmbedding } from '@/lib/embeddings';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt', '.md', '.csv', '.pptx', '.xlsx']);
const STORAGE_BUCKET = 'documents';

const MIME_TYPES: Record<string, string> = {
  '.pdf':  'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt':  'text/plain',
  '.md':   'text/markdown',
  '.csv':  'text/csv',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export async function POST(request: NextRequest) {
  let storagePath: string | null = null;
  let documentId: string | null = null;

  // createServerSupabaseClient uses SUPABASE_SERVICE_ROLE_KEY — required for Storage
  const supabase = createServerSupabaseClient();

  try {
    // ── Step 1: Parse & validate ─────────────────────────────────────────────
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    console.log('Step 1: File received', file.name, `(${(file.size / 1024).toFixed(1)} KB)`);

    const ext = path.extname(file.name).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: 'Invalid file type. Accepted: .pdf, .docx, .txt, .md, .csv, .pptx, .xlsx' },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File exceeds the 20 MB limit.' }, { status: 400 });
    }

    // ── Document count limit ─────────────────────────────────────────────────
    const { count, error: countError } = await supabase
      .from('documents')
      .select('id', { count: 'exact', head: true });

    if (countError) {
      console.error('Step 1 count error:', countError);
      return NextResponse.json(
        { error: `DB count failed: ${countError.message}`, detail: countError },
        { status: 500 },
      );
    }

    if ((count ?? 0) >= 10) {
      return NextResponse.json(
        { error: 'Document limit reached (max 10). Delete some documents first.' },
        { status: 429 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // ── Step 2: Upload to Supabase Storage ───────────────────────────────────
    console.log('Step 2: Uploading to Supabase Storage bucket:', STORAGE_BUCKET);

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    storagePath = `${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: MIME_TYPES[ext] ?? 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) {
      console.error('Step 2 storage error:', uploadError);
      return NextResponse.json(
        {
          error: `Storage upload failed: ${uploadError.message}`,
          hint: uploadError.message.includes('not found')
            ? 'Bucket "documents" does not exist. Create it in Supabase → Storage.'
            : uploadError.message.includes('Unauthorized') || uploadError.message.includes('permission')
            ? 'Check that SUPABASE_SERVICE_ROLE_KEY is set correctly in .env.local'
            : undefined,
          detail: uploadError,
        },
        { status: 500 },
      );
    }

    const { data: { publicUrl } } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    console.log('Step 2: Storage upload OK, path:', storagePath);

    // ── Step 3: Extract text ─────────────────────────────────────────────────
    console.log('Step 3: Extracting text from', ext);

    let text: string;
    try {
      text = await extractText(buffer, file.name);
    } catch (extractErr) {
      const msg = extractErr instanceof Error ? extractErr.message : String(extractErr);
      console.error('Step 3 extraction error:', extractErr);
      await cleanup(supabase, storagePath, null);
      return NextResponse.json(
        { error: `Text extraction failed: ${msg}`, stack: extractErr instanceof Error ? extractErr.stack : undefined },
        { status: 422 },
      );
    }

    if (!text.trim()) {
      console.warn('Step 3: No text extracted from file.');
      await cleanup(supabase, storagePath, null);
      return NextResponse.json(
        { error: 'No extractable text found in the uploaded file.' },
        { status: 422 },
      );
    }

    console.log(`Step 3: Extracted ${text.length} characters.`);

    // ── Step 4: Chunk text ───────────────────────────────────────────────────
    console.log('Step 4: Chunking text...');
    const chunks = chunkText(text);
    console.log(`Step 4: Created ${chunks.length} chunks.`);

    // ── Step 5: Insert document row ──────────────────────────────────────────
    console.log('Step 5: Inserting document record into DB...');

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        name: file.name,
        file_url: publicUrl,
        file_type: ext.slice(1), // 'pdf' | 'docx'
      })
      .select('id')
      .single();

    if (docError || !doc) {
      console.error('Step 5 document insert error:', docError);
      await cleanup(supabase, storagePath, null);
      return NextResponse.json(
        { error: `Document record insert failed: ${docError?.message ?? 'no data returned'}`, detail: docError },
        { status: 500 },
      );
    }

    documentId = doc.id as string;
    console.log('Step 5: Document inserted, id:', documentId);

    // ── Step 6: Generate embeddings ──────────────────────────────────────────
    console.log(`Step 6: Generating embeddings for ${chunks.length} chunks...`);

    const chunkRows: {
      document_id: string;
      content: string;
      chunk_index: number;
      embedding: number[];
    }[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      try {
        const embedding = await getEmbedding(chunk.content);
        chunkRows.push({
          document_id: documentId,
          content: chunk.content,
          chunk_index: chunk.chunkIndex,
          embedding,
        });
        if (i % 5 === 0 || i === chunks.length - 1) {
          console.log(`Step 6: Embedded ${i + 1}/${chunks.length} chunks.`);
        }
      } catch (embErr) {
        const msg = embErr instanceof Error ? embErr.message : String(embErr);
        console.error(`Step 6 embedding error at chunk ${i}:`, embErr);
        await cleanup(supabase, storagePath, documentId);
        return NextResponse.json(
          { error: `Embedding generation failed at chunk ${i}: ${msg}`, stack: embErr instanceof Error ? embErr.stack : undefined },
          { status: 500 },
        );
      }
    }

    // ── Step 7: Bulk insert chunks ───────────────────────────────────────────
    console.log(`Step 7: Inserting ${chunkRows.length} chunk rows into DB...`);

    const { error: chunksError } = await supabase.from('chunks').insert(chunkRows);

    if (chunksError) {
      console.error('Step 7 chunks insert error:', chunksError);
      await cleanup(supabase, storagePath, documentId);
      return NextResponse.json(
        { error: `Chunk insert failed: ${chunksError.message}`, detail: chunksError },
        { status: 500 },
      );
    }

    console.log('Step 7: Chunks inserted OK.');

    // ── Step 8: Update chunk_count ───────────────────────────────────────────
    console.log('Step 8: Updating chunk_count...');

    await supabase
      .from('documents')
      .update({ chunk_count: chunkRows.length })
      .eq('id', documentId);

    console.log('Step 8: Done! Upload pipeline complete.');

    return NextResponse.json({
      success: true,
      documentId,
      chunkCount: chunkRows.length,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    console.error('Upload handler unhandled error:', err);
    await cleanup(supabase, storagePath, documentId);
    return NextResponse.json({ error: msg, stack }, { status: 500 });
  }
}

async function cleanup(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  storagePath: string | null,
  documentId: string | null,
) {
  if (storagePath) {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]).catch(() => {});
  }
  if (documentId) {
    await supabase.from('documents').delete().eq('id', documentId).catch(() => {});
  }
}
