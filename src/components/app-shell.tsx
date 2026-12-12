import { useEffect, useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { HabitForm } from "@/components/habit-form"
import { TabBar } from "@/components/tab-bar"
import { TopBar } from "@/components/top-bar"
import { isEntitled } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { haptic, tg } from "@/lib/telegram"

const MAIN = ["/", "/habits", "/stats", "/more"]

export function AppShell() {
  const me = useMe()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isMain = MAIN.includes(pathname)
  const [formOpen, setFormOpen] = useState(false)

  // Telegram'ning "Orqaga" tugmasi: ichki sahifalarda ko'rinadi
  useEffect(() => {
    const bb = tg()?.BackButton
    if (!bb) return
    const onBack = () => {
      if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
      else navigate("/")
    }
    if (isMain) {
      bb.hide()
    } else {
      bb.show()
      bb.onClick(onBack)
    }
    return () => bb.offClick(onBack)
  }, [isMain, navigate])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const onAdd = () => {
    if (!isEntitled(me)) {
      haptic.error()
      toast.error("Odat qo'shish uchun a'zolik faol bo'lishi kerak")
      return
    }
    setFormOpen(true)
  }

  return (
    <div className="safe-top min-h-svh pb-32">
      <TopBar />
      <main key={pathname} className="animate-page mx-auto max-w-md">
        <Outlet />
      </main>
      <TabBar onAdd={onAdd} />
      <HabitForm open={formOpen} onOpenChange={setFormOpen} habit={null} />
    </div>
  )
}