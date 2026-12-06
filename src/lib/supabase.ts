import { createClient } from '@supabase/supabase-js';

// Retrieve credentials from Vite env, local settings override, or project defaults
const DEFAULT_SUPABASE_URL = 'https://eacyfcynfxijbnmkdpwm.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_tKLVFSQWY38dFo0EbxgL8A_Ym4A9UCa';

const envUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

const storedUrl = typeof window !== 'undefined' ? localStorage.getItem('custom_supabase_url') || '' : '';
const storedAnonKey = typeof window !== 'undefined' ? localStorage.getItem('custom_supabase_anon_key') || '' : '';

export const supabaseUrl = storedUrl || envUrl;
export const supabaseAnonKey = storedAnonKey || envAnonKey;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  supabaseAnonKey.length > 20
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

/**
 * Checks connection to configured Supabase instance
 */
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  if (!supabase) {
    return {
      success: false,
      message: 'Supabase URL and Anon Key are not configured. Currently running in Local Storage mode.'
    };
  }

  try {
    const { error } = await supabase.from('profiles').select('id').limit(1);
    if (error && error.code !== 'PGRST116') {
      return {
        success: false,
        message: `Connected to Supabase endpoint, but table query returned: ${error.message}. Please ensure migrations from 'supabase/migrations' have been executed.`
      };
    }
    return {
      success: true,
      message: 'Successfully connected to Supabase PostgreSQL database!'
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Failed to connect: ${err.message || 'Unknown network error'}`
    };
  }
}

