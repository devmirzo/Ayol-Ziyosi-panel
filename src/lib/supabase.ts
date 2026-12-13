import { createClient } from "@supabase/supabase-js"

// Kirish tokeni faqat xotirada saqlanadi (sahifa yopilsa, Telegram orqali qayta olinadi)
let token: string | null = null
export const setAccessToken = (t: string | null) => {
  token = t
}
export const getAccessToken = () => token

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
if (!url || !key) {
  throw new Error(
    "Sozlama yetishmayapti: VITE_SUPABASE_URL yoki VITE_SUPABASE_ANON_KEY (Vercel → Settings → Environment Variables, so'ng Redeploy)"
  )
}

export const supabase = createClient(url, key, { accessToken: async () => token })