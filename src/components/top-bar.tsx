import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Flower2, Moon, Sun, Users } from "lucide-react"
import { Avatar } from "@/components/ios"
import { useMe } from "@/lib/auth"
import { tg } from "@/lib/telegram"
import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

export function TopBar() {
  const me = useMe()
  const navigate = useNavigate()
  const { mode, setPref } = useTheme()
  const [scrolled, setScrolled] = useState(false)
  const photo = tg()?.initDataUnsafe.user?.photo_url

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])

  return (
    <div
      className={cn(
        "glass sticky top-0 z-30 flex h-14 items-center justify-between px-4 transition-shadow",
        scrolled && "shadow-[0_1px_0_0_var(--border)]"
      )}
    >
      <button
        type="button"
        aria-label="Bosh sahifa"
        onClick={() => navigate("/")}
        className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground active:scale-95"
      >
        <Flower2 className="size-5" />
      </button>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          aria-label="Rejimni almashtirish"
          onClick={() => setPref(mode === "dark" ? "light" : "dark")}
          className="grid size-11 place-items-center rounded-full text-muted-foreground active:bg-muted"
        >
          {mode === "dark" ? <Sun className="size-[22px]" /> : <Moon className="size-[22px]" />}
        </button>
        <button
          type="button"
          aria-label="Klub a'zolari"
          onClick={() => navigate("/club")}
          className="grid size-11 place-items-center rounded-full text-muted-foreground active:bg-muted"
        >
          <Users className="size-[22px]" />
        </button>
        <button
          type="button"
          aria-label="Profil"
          onClick={() => navigate("/profile")}
          className="ml-1 rounded-full ring-2 ring-primary/70 active:scale-95"
        >
          <Avatar name={me.full_name} src={photo} size={36} />
        </button>
      </div>
    </div>
  )
}