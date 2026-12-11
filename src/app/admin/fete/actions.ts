'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

async function authorizedAdmin() {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return null;
  const { data: allowed, error: roleError } = await supabase.rpc('is_admin');
  if (roleError || !allowed) return null;
  return supabase;
}

export async function updateChristmasRequestStatus(formData: FormData) {
  const supabase = await authorizedAdmin();
  if (!supabase) throw new Error('Session administrateur requise.');
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
     || !['requested','contacted','confirmed','cancelled'].includes(status)) {
    throw new Error('Demande invalide.');
  }
  const { error } = await supabase.from('christmas_event_requests')
    .update({status,updated_at:new Date().toISOString()}).eq('id',id);
  if (error) throw new Error('Le statut n’a pas pu être mis à jour.');
  revalidatePath('/admin/fete');
}
