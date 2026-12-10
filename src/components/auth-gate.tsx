import type { ReactNode } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/lib/auth"
import { tg } from "@/lib/telegram"

const BOT = import.meta.env.VITE_BOT_USERNAME as string

function openBot() {
  const url = `https://t.me/${BOT}`
  const w = tg()
  if (w?.initData) w.openTelegramLink(url)
  else window.open(url, "_blank")
}

function Screen({ emoji, title, text, children }: {
  emoji: string
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <div className="safe-top safe-bottom flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm text-center">
        <CardContent className="space-y-4 pt-6">
          <div className="text-5xl">{emoji}</div>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{text}</p>
          {children}
        </CardContent>
      </Card>
    </div>
  )
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { state, retry } = useAuth()

  switch (state.kind) {
    case "ready":
      return <>{children}</>
    case "loading":
      return (
        <div className="flex min-h-svh items-center justify-center">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      )
    case "not_telegram":
      return (
        <Screen
          emoji="🌸"
          title="Faqat Telegram ichida"
          text="Bu panel Telegram orqali ochiladi. Botga kiring va «Odatlarim» yoki /panel tugmasini bosing."
        >
          <Button onClick={openBot} className="w-full">Botni ochish</Button>
        </Screen>
      )
    case "not_registered":
      return (
        <Screen
          emoji="✍️"
          title="Avval ro'yxatdan o'ting"
          text="Sizning hisobingiz topilmadi. Botda /start bosib, ro'yxatdan o'ting."
        >
          <Button onClick={openBot} className="w-full">Botga o'tish</Button>
        </Screen>
      )
    case "banned":
      return (
        <Screen
          emoji="🚫"
          title="Hisob bloklangan"
          text="Savollar bo'lsa, klub administratori bilan bog'laning."
        />
      )
    case "error":
      return (
        <Screen emoji="⚠️" title="Xatolik" text={state.message}>
          <Button onClick={retry} variant="secondary" className="w-full">Qayta urinish</Button>
        </Screen>
      )
  }
}