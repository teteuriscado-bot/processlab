export const supabaseUrl = (process.env.REACT_APP_SUPABASE_URL || '').trim()
export const supabaseAnonKey = (process.env.REACT_APP_SUPABASE_ANON_KEY || '').trim()

function isPlaceholder(value) {
  return !value || value.includes('YOUR_') || value.includes('xxxxxxxx')
}

export const hasSupabaseConfig = !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseAnonKey)
export const appMode = hasSupabaseConfig ? 'cloud' : 'pilot'

export const DEMO_USER = {
  id: 'pilot-user',
  email: 'piloto@processlab.local',
  role: 'pilot_admin',
}
