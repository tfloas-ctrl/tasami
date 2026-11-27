import { supabase } from '@/lib/supabase';
import type { Bilingual } from '@/lib/types';

const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const PROOF_ACCEPT = allowed.join(',');

export function validateProof(file: File): Bilingual | null {
  if (!allowed.includes(file.type)) return { ar: 'الصيغ المسموحة: JPG أو PNG أو WEBP أو PDF.', en: 'Allowed formats: JPG, PNG, WEBP or PDF.' };
  if (file.size > MAX_PROOF_BYTES) return { ar: 'الحد الأقصى لحجم الملف 5 ميغابايت.', en: 'Maximum file size is 5 MB.' };
  return null;
}

export async function uploadProof(userId: string, file: File) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_').slice(-80) || 'proof';
  const path = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from('deposit-proofs').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}
