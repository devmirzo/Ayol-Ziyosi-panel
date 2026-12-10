// Telegram Mini App (WebApp) bilan ishlash uchun yordamchilar.
type TgUser = {
  id: number
  first_name: string
  last_name?: string
  username?: string
  photo_url?: string
}

type TgWebApp = {
  initData: string
  initDataUnsafe: { user?: TgUser }
  colorScheme: "light" | "dark"
  platform: string
  version: string
  ready(): void
  expand(): void
  close(): void
  setHeaderColor(color: string): void
  setBackgroundColor(color: string): void
  disableVerticalSwipes?(): void
  onEvent(event: string, cb: () => void): void
  offEvent(event: string, cb: () => void): void
  openLink(url: string): void
  openTelegramLink(url: string): void
  HapticFeedback?: {
    impactOccurred(style: "light" | "medium" | "heavy" | "rigid" | "soft"): void
    notificationOccurred(type: "error" | "success" | "warning"): void
    selectionChanged(): void
  }
  BackButton?: {
    show(): void
    hide(): void
    onClick(cb: () => void): void
    offClick(cb: () => void): void
  }
}

declare global {
  interface Window {
    Telegram?: { WebApp: TgWebApp }
  }
}

export const tg = () => window.Telegram?.WebApp

// Haqiqiy Telegram ichida ochilganmi? (initData faqat Telegram ichida bo'ladi)
export const inTelegram = () => !!tg()?.initData

export function initTelegram() {
  const w = tg()
  if (!w) return
  w.ready()
  w.expand()
  w.disableVerticalSwipes?.()
}

// iOS kabi yengil titrash (Telegram'da ishlaydi, brauzerda jim)
export const haptic = {
  tap: () => tg()?.HapticFeedback?.impactOccurred("light"),
  select: () => tg()?.HapticFeedback?.selectionChanged(),
  success: () => tg()?.HapticFeedback?.notificationOccurred("success"),
  error: () => tg()?.HapticFeedback?.notificationOccurred("error"),
}