import {
  Apple, BedDouble, BookOpen, Droplets, Dumbbell, Footprints, Heart, Moon, PenLine,
  Pill, Sparkles, Sun, Sunrise, Sunset, Wind, type LucideIcon,
} from "lucide-react"

const RULES: [RegExp, LucideIcon][] = [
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

// Odat nomiga mos ikonka
export function iconForHabit(title: string): LucideIcon {
  return RULES.find(([re]) => re.test(title))?.[1] ?? Sparkles
}

// Bot bilan bir xil: namoz uchun "keyinroq" 15 daqiqa, boshqalar uchun 60
export const snoozeFor = (title: string) =>
  /namoz|bomdod|peshin|asr|shom|xufton|tahajjud/i.test(title) ? 15 : 60