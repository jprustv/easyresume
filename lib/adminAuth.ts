import { supabaseAdmin } from '@/lib/supabase';

export async function verifyAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('admin_users')
    .select('id')
    .eq('user_id', userId)
    .single();
  return !error && !!data;
}
