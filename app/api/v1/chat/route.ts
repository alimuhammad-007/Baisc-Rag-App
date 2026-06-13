import { NextRequest, NextResponse } from 'next/server';
import { createGroq } from '@ai-sdk/groq';
import { generateText } from 'ai';
import { getEmbedding } from '@/lib/embeddings';
import { createServerSupabaseClient } from '@/lib/supabase';
import { validateApiKey } from '@/lib/apiAuth';

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

interface MatchedChunk {
  id: string;
  document_id: string;
  content: string;
  chunk_index: number;
  similarity: number;
}

export async function POST(request: NextRequest) {
  if (!(await validateApiKey(request))) {
    return NextResponse.json({ error: 'Invalid API key.' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { question, document_ids } = body as { question?: string; document_ids?: string[] };

  if (!question?.trim()) {
    return NextResponse.json({ error: 'question is required.' }, { status: 400 });
  }

  const supabase = createServerSupabaseClient();

  let embedding: number[];
  try {
    embedding = await getEmbedding(question);
  } catch {
    return NextResponse.json({ error: 'Failed to embed question.' }, { status: 500 });
  }

  const fetchCount = document_ids?.length ? 15 : 5;

  const { data: rawChunks, error: rpcError } = await supabase.rpc('match_chunks', {
    query_embedding: embedding,
    match_count: fetchCount,
  });

  if (rpcError) {
    return NextResponse.json({ error: 'Failed to retrieve relevant chunks.' }, { status: 500 });
  }

  let filtered = (rawChunks ?? []) as MatchedChunk[];
  if (document_ids?.length) {
    filtered = filtered.filter((c) => document_ids.includes(c.document_id)).slice(0, 5);
  }

  if (!filtered.length) {
    return NextResponse.json({
      answer: 'No relevant content found for your question in the selected documents.',
      sources: [],
    });
  }

  const uniqueDocIds = Array.from(new Set(filtered.map((c) => c.document_id)));

  const { data: docs } = await supabase
    .from('documents')
    .select('id, name')
    .in('id', uniqueDocIds);

  const docNameMap = new Map<string, string>(
    (docs ?? []).map((d: { id: string; name: string }) => [d.id, d.name]),
  );

  const context = filtered
    .map((c) => `[Doc: ${docNameMap.get(c.document_id) ?? 'Unknown'}, Chunk: ${c.chunk_index}]\n${c.content}`)
    .join('\n\n---\n\n');

  const { text } = await generateText({
    model: groq('llama-3.3-70b-versatile'),
    system:
      'You are a helpful assistant. Answer questions based ONLY on the provided ' +
      'document context. Give clean, natural answers without inline citations.',
    messages: [{ role: 'user', content: `Context:\n${context}\n\nQuestion: ${question}` }],
  });

  const answer = text
    .replace(/\[Doc:[^\]]*\]/g, '')
    .replace(/\[Chunk:[^\]]*\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const sources = filtered.map((c) => ({
    doc_name: docNameMap.get(c.document_id) ?? 'Unknown',
    chunk_index: c.chunk_index,
    content: c.content,
    similarity: Math.round(c.similarity * 100),
  }));

  return NextResponse.json({ answer, sources });
}
