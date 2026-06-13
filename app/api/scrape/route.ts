import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { scrapeUrl } from '@/lib/scraper';
import { chunkText } from '@/lib/chunker';
import { getEmbedding } from '@/lib/embeddings';

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  let documentId: string | null = null;

  try {
    const body = await request.json().catch(() => ({}));
    const { url } = body as { url?: string };

    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'URL is required.' }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return NextResponse.json(
        { error: 'Only http:// and https:// URLs are supported.' },
        { status: 400 },
      );
    }

    const { text, title } = await scrapeUrl(url);

    if (!text.trim()) {
      return NextResponse.json(
        { error: 'No extractable text found at that URL.' },
        { status: 422 },
      );
    }

    const chunks = chunkText(text);

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({ name: title, file_url: url, file_type: 'url' })
      .select('id')
      .single();

    if (docError || !doc) {
      return NextResponse.json(
        { error: `Document insert failed: ${docError?.message ?? 'no data returned'}` },
        { status: 500 },
      );
    }

    documentId = doc.id as string;

    const chunkRows: {
      document_id: string;
      content: string;
      chunk_index: number;
      embedding: number[];
    }[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const embedding = await getEmbedding(chunks[i].content);
      chunkRows.push({
        document_id: documentId,
        content: chunks[i].content,
        chunk_index: chunks[i].chunkIndex,
        embedding,
      });
    }

    const { error: chunksError } = await supabase.from('chunks').insert(chunkRows);
    if (chunksError) {
      try { await supabase.from('documents').delete().eq('id', documentId); } catch { /* ignore */ }
      return NextResponse.json(
        { error: `Chunk insert failed: ${chunksError.message}` },
        { status: 500 },
      );
    }

    await supabase.from('documents').update({ chunk_count: chunkRows.length }).eq('id', documentId);

    return NextResponse.json({ success: true, documentId, chunkCount: chunkRows.length, title });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (documentId) {
      try { await supabase.from('documents').delete().eq('id', documentId); } catch { /* ignore */ }
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
