import { getAccessToken } from "@/lib/supabase"

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-actions`

export class AdminError extends Error {
  code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

const texts: Record<string, string> = {
  already_reviewed: "Bu ariza allaqachon ko'rib chiqilgan.",
  no_group: "Klub guruhi ulanmagan. Guruhda /setgroup buyrug'ini yozing.",
  no_link: "GROUP_LINK secret'i kiritilmagan (Supabase → Edge Functions → Secrets).",
  payment_failed: "To'lovni yozib bo'lmadi. Qayta urinib ko'ring.",
  owner_only: "Bu amal faqat klub egasi uchun.",
  cannot_touch_staff: "Adminlarga bu amalni qo'llab bo'lmaydi.",
  forbidden: "Ruxsat yo'q.",
  unauthorized: "Seans tugagan. Panelni qayta oching.",
  bad_value: "Qiymat noto'g'ri.",
  bad_days: "Kunlar soni 1 dan 3650 gacha bo'lishi kerak.",
  bad_text: "Matn 2 dan 3500 belgigacha bo'lishi kerak.",
  no_recipients: "Yuboriladigan a'zo topilmadi.",
  not_found: "Topilmadi.",
}

export const adminErrorText = (e: unknown) =>
  (e instanceof AdminError && texts[e.code]) || "Xatolik yuz berdi. Qayta urinib ko'ring."

export async function callAdmin<T = Record<string, unknown>>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const res = await fetch(FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getAccessToken() ?? ""}` },
    body: JSON.stringify({ action, ...payload }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new AdminError(data.error ?? `http_${res.status}`)
  return data as T
}