import { createServerSupabaseClient } from '@/lib/supabase';

export async function validateApiKey(request: Request): Promise<boolean> {
  const auth = request.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return false;

  const key = auth.slice(7).trim();
  if (!key) return false;

  const supabase = createServerSupabaseClient();

  const { data } = await supabase
    .from('api_keys')
    .select('id')
    .eq('key', key)
    .eq('is_active', true)
    .single();

  if (!data) return false;

  // Fire-and-forget timestamp update
  supabase
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', data.id);

  return true;
}
