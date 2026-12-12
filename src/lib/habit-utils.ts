import {
  Apple, BedDouble, BookOpen, Droplets, Dumbbell, Footprints, Heart, Moon, PenLine,
  Pill, Sparkles, Sun, Sunrise, Sunset, Wind, type LucideIcon,
} from "lucide-react"

const ICON_RULES: [RegExp, LucideIcon][] = [
  [/bomdod|tong\b/i, Sunrise],
  [/peshin/i, Sun],
  [/asr|shom/i, Sunset],
  [/xufton|tahajjud|namoz/i, Moon],
  [/quron|kitob|o['ʻ’]?qi|mutolaa/i, BookOpen],
  [/suv|ichish/i, Droplets],
  [/piyoda|yur|qadam|sayr/i, Footprints],
  [/uxla|uyqu|yot/i, BedDouble],
  [/sport|mashq|yugur|yoga/i, Dumbbell],
  [/dori|vitamin/i, Pill],
  [/ovqat|meva|sabzavot|salat|nonushta/i, Apple],
  [/zikr|duo|tasbeh|ibodat|shukr/i, Heart],
  [/yoz|jurnal|kundalik/i, PenLine],
  [/meditatsiya|nafas|dam olish/i, Wind],
]

export function iconForHabit(title: string): LucideIcon {
  return ICON_RULES.find(([re]) => re.test(title))?.[1] ?? Sparkles
}

// Bot bilan bir xil: namoz uchun "keyinroq" 15 daqiqa, boshqalar uchun 60
export const snoozeFor = (title: string) =>
  /namoz|bomdod|peshin|asr|shom|xufton|tahajjud/i.test(title) ? 15 : 60

// ===== Rangli emoji (nomiga qarab avtomatik, xohlasa a'zo o'zi tanlaydi) =====
const EMOJI_RULES: [RegExp, string][] = [
  [/bomdod|tong\b/i, "🌅"],
  [/peshin/i, "☀️"],
  [/asr/i, "🌤️"],
  [/shom/i, "🌇"],
  [/xufton|tahajjud/i, "🌙"],
  [/namoz/i, "🕌"],
  [/quron/i, "📖"],
  [/zikr|tasbeh|duo/i, "📿"],
  [/kitob|o['ʻ’]?qi|mutolaa/i, "📚"],
  [/suv|ichish/i, "💧"],
  [/piyoda|yur|qadam|sayr/i, "🚶‍♀️"],
  [/uxla|uyqu|yot\b/i, "😴"],
  [/yoga|meditatsiya|nafas/i, "🧘‍♀️"],
  [/sport|mashq|yugur/i, "💪"],
  [/dori|vitamin/i, "💊"],
  [/ovqat|meva|sabzavot|salat|nonushta/i, "🥗"],
  [/yoz|jurnal|kundalik/i, "✍️"],
]

export const emojiForTitle = (title: string) =>
  EMOJI_RULES.find(([re]) => re.test(title))?.[1] ?? "✨"

export const habitEmoji = (h: { title: string; icon?: string | null }) =>
  h.icon || emojiForTitle(h.title)

export const HABIT_EMOJIS = [
  "🌅", "☀️", "🌤️", "🌇", "🌙", "🕌", "📿", "📖", "📚", "💧", "🚶‍♀️", "🏃‍♀️", "🧘‍♀️",
  "💪", "🥗", "🍎", "💊", "😴", "✍️", "🧠", "🌸", "🌿", "❤️", "🦷", "☕", "🎯",
]