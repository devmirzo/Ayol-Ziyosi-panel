import { tg } from "@/lib/telegram"

// Botni ochish (Telegram ichida bo'lsa, panel yopilmasdan botga o'tadi)
export function openBot() {
  const url = `https://t.me/${import.meta.env.VITE_BOT_USERNAME}`
  const w = tg()
  if (w?.initData) w.openTelegramLink(url)
  else window.open(url, "_blank")
}