import type { ReactNode } from "react"
import { ChevronRight, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { statusLabel } from "@/lib/format"
import { haptic } from "@/lib/telegram"

// Katta iOS uslubidagi sarlavha
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <header className="flex items-end justify-between gap-3 px-4 pb-3 pt-6">
      <div className="min-w-0">
        <h1 className="truncate text-[2rem] font-bold leading-tight tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

// Guruhlangan (inset grouped) ro'yxat bloki
export function Section({
  title,
  footer,
  children,
  className,
}: {
  title?: string
  footer?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("px-4", className)}>
      {title && (
        <h2 className="px-4 pb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </h2>
      )}
      <div className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/60">
        {children}
      </div>
      {footer && <p className="px-4 pt-1.5 text-xs text-muted-foreground">{footer}</p>}
    </section>
  )
}

// Ro'yxat qatori: ikonka, sarlavha, pastki matn, o'ng tomondagi qiymat
export function Row({
  icon: Icon,
  iconClass = "bg-primary text-primary-foreground",
  title,
  subtitle,
  trailing,
  onClick,
  chevron,
}: {
  icon?: LucideIcon
  iconClass?: string
  title: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  chevron?: boolean
}) {
  const body = (
    <>
      {Icon && (
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", iconClass)}>
          <Icon className="size-[18px]" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px]">{title}</span>
        {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
      </span>
      {trailing && <span className="shrink-0 text-sm text-muted-foreground">{trailing}</span>}
      {(chevron ?? !!onClick) && <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />}
    </>
  )
  if (!onClick) return <div className="flex items-center gap-3 px-4 py-3">{body}</div>
  return (
    <button
      type="button"
      onClick={() => {
        haptic.tap()
        onClick()
      }}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted/70"
    >
      {body}
    </button>
  )
}

// iOS'dagi segmentli tanlov
export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div
      className="grid gap-1 rounded-xl bg-muted p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => {
            haptic.select()
            onChange(o.value)
          }}
          className={cn(
            "rounded-lg py-2 text-sm font-medium transition-all",
            value === o.value ? "bg-card shadow-sm" : "text-muted-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const pillStyles: Record<string, string> = {
  active: "bg-success text-success-foreground",
  expired: "bg-warning text-warning-foreground",
  pending: "bg-muted text-muted-foreground",
  banned: "bg-destructive text-white",
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", pillStyles[status])}>
      {statusLabel[status] ?? status}
    </span>
  )
}

export function Avatar({ name, src, size = 56 }: { name: string; src?: string; size?: number }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("")
  const style = { width: size, height: size }
  return src ? (
    <img src={src} alt="" className="rounded-full object-cover" style={style} />
  ) : (
    <div
      className="grid place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground"
      style={{ ...style, fontSize: size * 0.36 }}
    >
      {initials}
    </div>
  )
}