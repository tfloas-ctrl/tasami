import { createClient } from '@supabase/supabase-js';

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const clientUrl = supabaseUrl || 'https://tasami-config-missing.invalid';
const clientKey = supabaseAnonKey || 'tasami-public-config-missing';

export const supabase = createClient(clientUrl, clientKey);
