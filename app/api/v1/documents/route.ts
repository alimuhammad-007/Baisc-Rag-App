import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { validateApiKey } from '@/lib/apiAuth';

export async function GET(request: NextRequest) {
  if (!(await validateApiKey(request))) {
    return NextResponse.json({ error: 'Invalid API key.' }, { status: 401 });
  }

  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('documents')
    .select('id, name, file_type, chunk_count, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}
