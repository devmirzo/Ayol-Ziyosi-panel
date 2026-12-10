import { useEffect } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { TabBar } from "@/components/tab-bar"
import { tg } from "@/lib/telegram"

const MAIN = ["/", "/habits", "/stats", "/club", "/profile"]

export function AppShell() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isMain = MAIN.includes(pathname)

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

  return (
    <div className="safe-top min-h-svh pb-28">
      <main key={pathname} className="animate-page mx-auto max-w-md">
        <Outlet />
      </main>
      <TabBar />
    </div>
  )
}