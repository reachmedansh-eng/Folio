import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** True once the Supabase project URL and anon key are provided (see .env.example). */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * The single Supabase client for the app, or null when the project is not configured yet.
 * Sessions are persisted and refreshed by Supabase Auth itself; the app never stores credentials.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // PKCE: OAuth and email-link redirects return a one-time code that the client exchanges.
        flowType: 'pkce',
      },
    })
  : null
