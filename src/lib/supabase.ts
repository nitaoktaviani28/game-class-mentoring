import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const isPlaceholder = (v?: string) => !v || v.includes('YOUR-')

/** False until real credentials are put in .env.local. The UI never fakes auth or persistence when false. */
export const isSupabaseConfigured = !isPlaceholder(url) && !isPlaceholder(key)

export const supabase = createClient(
  isSupabaseConfigured ? url! : 'http://localhost:54321',
  isSupabaseConfigured ? key! : 'not-configured',
)
