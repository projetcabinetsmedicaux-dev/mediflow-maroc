import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../utils/supabase/info'

const env = (import.meta as ImportMeta & {env: Record<string, string | undefined>}).env
export const supabaseUrl = (env.VITE_SUPABASE_URL || `https://${projectId}.supabase.co`).replace(/\/+$/, '')
export const db = createClient(supabaseUrl, env.VITE_SUPABASE_ANON_KEY || publicAnonKey)
export const supabase = db
