import { createClient } from "@supabase/supabase-js"

// Kirish tokeni faqat xotirada saqlanadi (sahifa yopilsa, Telegram orqali qayta olinadi)
let token: string | null = null
export const setAccessToken = (t: string | null) => {
  token = t
}
export const getAccessToken = () => token

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  { accessToken: async () => token }
)