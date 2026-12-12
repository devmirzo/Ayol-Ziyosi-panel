import { useQuery } from "@tanstack/react-query"
import { getAccessToken } from "@/lib/supabase"

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tg-file`

export type TgBlob = { url: string; type: string }

// Telegram fayli (file_id) -> brauzer ko'rsata oladigan vaqtinchalik manzil
export async function fetchTgBlob(fileId: string): Promise<TgBlob> {
  const res = await fetch(`${FN}?id=${encodeURIComponent(fileId)}`, {
    headers: { Authorization: `Bearer ${getAccessToken() ?? ""}` },
  })
  if (!res.ok) throw new Error(`tg-file ${res.status}`)
  const blob = await res.blob()
  return { url: URL.createObjectURL(blob), type: blob.type }
}

export function useTgBlob(fileId: string | null | undefined) {
  return useQuery({
    queryKey: ["tgfile", fileId],
    enabled: !!fileId,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    queryFn: () => fetchTgBlob(fileId!),
  })
}

// Faqat rasm manzili kerak bo'lganda (avatarlar uchun)
export function useTgFile(fileId: string | null | undefined) {
  const q = useTgBlob(fileId)
  return { data: q.data?.url, isLoading: q.isLoading }
}