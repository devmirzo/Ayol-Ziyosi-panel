import { NavLink } from "react-router-dom"
import { ChartColumn, House, LayoutGrid, ListChecks, Plus, type LucideIcon } from "lucide-react"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type Tab = { to: string; label: string; icon: LucideIcon; end?: boolean }

const left: Tab[] = [
  { to: "/", label: "Bosh", icon: House, end: true },
  { to: "/habits", label: "Odatlar", icon: ListChecks },
]
const right: Tab[] = [
  { to: "/stats", label: "Natija", icon: ChartColumn },
  { to: "/more", label: "Ko'proq", icon: LayoutGrid },
]

function TabLink({ t }: { t: Tab }) {
  return (
    <NavLink
      to={t.to}
      end={t.end}
      onClick={() => haptic.select()}
      className="flex h-full flex-col items-center justify-center gap-0.5"
    >
      {({ isActive }) => (
        <>
          <t.icon className={cn("size-[26px] transition-colors", isActive ? "text-tint" : "text-muted-foreground")} />
          <span
            className={cn(
              "text-[11px] font-medium transition-colors",
              isActive ? "text-tint" : "text-muted-foreground"
            )}
          >
            {t.label}
          </span>
        </>
      )}
    </NavLink>
  )
}

export function TabBar({ onAdd }: { onAdd: () => void }) {
  return (
    <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/50">
      <div className="mx-auto grid h-[58px] max-w-md grid-cols-5 items-center px-2">
        {left.map((t) => (
          <TabLink key={t.to} t={t} />
        ))}
        <div className="relative grid h-full place-items-center">
          <button
            type="button"
            aria-label="Yangi odat"
            onClick={onAdd}
            className="absolute -top-6 grid size-[60px] place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/40 ring-4 ring-background transition-transform active:scale-90"
          >
            <Plus className="size-8" strokeWidth={2.5} />
          </button>
        </div>
        {right.map((t) => (
          <TabLink key={t.to} t={t} />
        ))}
      </div>
    </nav>
  )
}