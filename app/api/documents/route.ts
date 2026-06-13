import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

const STORAGE_BUCKET = 'documents';

// GET /api/documents — list all documents using the service-role key (bypasses RLS)
export async function GET() {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('documents')
    .select('id, name, file_type, chunk_count, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Documents fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

// DELETE /api/documents?id=<uuid> — delete one document
// DELETE /api/documents              — wipe every document row and its storage file
export async function DELETE(request: Request) {
  const supabase = createServerSupabaseClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  // ── Single-document delete ────────────────────────────────────────────────
  if (id) {
    const { error } = await supabase.from('documents').delete().eq('id', id);
    if (error) {
      console.error('Single document delete error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  // ── Delete all ────────────────────────────────────────────────────────────

  // List all files in the storage bucket and remove them
  const { data: files, error: listError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list('', { limit: 1000 });

  if (listError) {
    console.error('Storage list error:', listError);
  }

  if (files && files.length > 0) {
    const paths = files.map((f) => f.name);
    const { error: removeError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove(paths);
    if (removeError) {
      console.error('Storage remove error:', removeError);
    }
  }

  // Delete all document rows — chunks cascade automatically
  const { error: dbError } = await supabase
    .from('documents')
    .delete()
    .not('id', 'is', null);

  if (dbError) {
    console.error('Documents delete error:', dbError);
    return NextResponse.json({ error: 'Failed to delete documents.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
