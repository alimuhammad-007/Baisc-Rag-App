import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function GET() {
  const supabase = createServerSupabaseClient();

  const [
    { count: total_documents },
    { count: total_chunks },
    { count: total_questions },
    { data: docsForType },
    { data: recentRows },
    { data: usageRows },
  ] = await Promise.all([
    supabase.from('documents').select('id', { count: 'exact', head: true }),
    supabase.from('chunks').select('id', { count: 'exact', head: true }),
    supabase.from('query_logs').select('id', { count: 'exact', head: true }),
    supabase.from('documents').select('file_type'),
    supabase
      .from('query_logs')
      .select('question, doc_names, created_at')
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('query_logs')
      .select('doc_ids, doc_names')
      .limit(500),
  ]);

  // Documents by type — group in JS
  const typeMap = new Map<string, number>();
  for (const doc of docsForType ?? []) {
    const t = (doc.file_type as string | null) ?? 'unknown';
    typeMap.set(t, (typeMap.get(t) ?? 0) + 1);
  }
  const documents_by_type = Array.from(typeMap.entries())
    .map(([file_type, count]) => ({ file_type, count }))
    .sort((a, b) => b.count - a.count);

  // Most used docs — flatten arrays from usage rows
  const docUsage = new Map<string, { name: string; count: number }>();
  for (const row of usageRows ?? []) {
    const ids: string[] = row.doc_ids ?? [];
    const names: string[] = row.doc_names ?? [];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const name = names[i] ?? 'Unknown';
      const existing = docUsage.get(id);
      if (existing) existing.count++;
      else docUsage.set(id, { name, count: 1 });
    }
  }
  const most_used_docs = Array.from(docUsage.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return NextResponse.json({
    total_documents: total_documents ?? 0,
    total_chunks: total_chunks ?? 0,
    total_questions: total_questions ?? 0,
    documents_by_type,
    recent_questions: (recentRows ?? []).map((r) => ({
      question: r.question as string,
      doc_names: (r.doc_names as string[] | null) ?? [],
      created_at: r.created_at as string,
    })),
    most_used_docs,
  });
}
