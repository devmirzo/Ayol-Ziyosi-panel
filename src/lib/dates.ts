// Toshkent vaqti bo'yicha sana yordamchilari
export const DAY_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"]
const DAY_LONG = ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"]
const MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentyabr", "oktyabr", "noyabr", "dekabr",
]
const TZ = 5 * 3600_000

// "YYYY-MM-DD" (offset kunlarga siljitish mumkin)
export function tashkentDate(offset = 0): string {
  return new Date(Date.now() + TZ + offset * 86_400_000).toISOString().slice(0, 10)
}

export function addDays(d: string, n: number): string {
  return new Date(new Date(d + "T00:00:00Z").getTime() + n * 86_400_000).toISOString().slice(0, 10)
}

// 1 = dushanba ... 7 = yakshanba
export function isoDow(d: string): number {
  const w = new Date(d + "T00:00:00Z").getUTCDay()
  return w === 0 ? 7 : w
}

// Timestamp (UTC) -> Toshkent sanasi
export function dateOfTs(iso: string): string {
  return new Date(new Date(iso).getTime() + TZ).toISOString().slice(0, 10)
}

export function prettyDate(d: string): string {
  const [, m, day] = d.split("-").map(Number)
  return `${DAY_LONG[isoDow(d) - 1]}, ${day} ${MONTHS[m - 1]}`
}

export function tashkentHour(): number {
  return new Date(Date.now() + TZ).getUTCHours()
}

export function daysLeft(iso: string | null): number | null {
  if (!iso) return null
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)
}

export function daysLabel(days: number[]): string {
  return days.length === 7 ? "har kuni" : [...days].sort().map((d) => DAY_SHORT[d - 1]).join(", ")
}

export const hhmm = (t: string) => t.slice(0, 5)