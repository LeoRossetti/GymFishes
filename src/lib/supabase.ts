import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readSupabaseEnv } from './env'
import { patient } from './patience'

const { url, anonKey } = readSupabaseEnv(
  import.meta.env as unknown as Record<string, string | undefined>,
)

/** ms: long enough for a photo on a bad connection. */
const LONGEST = 60_000

export const supabase = createClient<Database>(url, anonKey, {
  global: { fetch: patient(LONGEST) },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
})
