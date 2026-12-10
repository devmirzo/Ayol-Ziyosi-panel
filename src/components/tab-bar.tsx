import { NavLink } from "react-router-dom"
import { ChartColumn, House, ListChecks, UserRound, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { haptic } from "@/lib/telegram"

const tabs = [
  { to: "/", label: "Bosh", icon: House, end: true },
  { to: "/habits", label: "Odatlar", icon: ListChecks, end: false },
  { to: "/stats", label: "Natija", icon: ChartColumn, end: false },
  { to: "/club", label: "Klub", icon: Users, end: false },
  { to: "/profile", label: "Profil", icon: UserRound, end: false },
]

export function TabBar() {
  return (
    <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/60">
      <ul className="mx-auto grid max-w-md grid-cols-5 px-2 pb-1 pt-1.5">
        {tabs.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.end}
              onClick={() => haptic.select()}
              className="flex flex-col items-center gap-0.5 py-1"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "grid h-7 w-14 place-items-center rounded-full transition-colors",
                      isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    )}
                  >
                    <t.icon className="size-5" />
                  </span>
                  <span
                    className={cn(
                      "text-[11px]",
                      isActive ? "font-semibold text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {t.label}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}