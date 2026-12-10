// Sana va pul formatlari (Toshkent vaqti)
const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

export function dateUz(iso: string | null | undefined): string {
  if (!iso) return "—"
  return dateFmt.format(new Date(iso)).replaceAll("/", ".")
}

export function money(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")
}

export const statusLabel: Record<string, string> = {
  pending: "Tasdiqlanmagan",
  active: "Faol",
  expired: "Muddati tugagan",
  banned: "Bloklangan",
}