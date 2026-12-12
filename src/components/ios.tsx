import type { ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react"
import { statusLabel } from "@/lib/format"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

// Katta iOS sarlavhasi (34px), ichki sahifalarda "‹ Orqaga" bilan
export function PageHeader({
  title,
  subtitle,
  action,
  back,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  back?: boolean
}) {
  const navigate = useNavigate()
  return (
    <header className="px-5 pb-3 pt-2">
      {back && (
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="-ml-1.5 mb-1 flex h-11 items-center gap-0.5 text-[17px] text-tint active:opacity-60"
        >
          <ChevronLeft className="size-6" /> Orqaga
        </button>
      )}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[34px] font-bold leading-[1.1] tracking-tight">{title}</h1>
          {subtitle && <p className="mt-0.5 text-[15px] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}

// Guruhlangan (inset grouped) blok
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
        <h2 className="px-4 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </h2>
      )}
      <div className="divide-y divide-border/50 overflow-hidden rounded-3xl bg-card shadow-sm">{children}</div>
      {footer && <p className="px-4 pt-2 text-[13px] leading-snug text-muted-foreground">{footer}</p>}
    </section>
  )
}

export function EmojiBadge({ emoji, size = 44 }: { emoji: string; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-2xl bg-muted/60"
      style={{ width: size, height: size, fontSize: size * 0.55 }}
    >
      {emoji}
    </span>
  )
}

// Ro'yxat qatori: ikonka (yoki emoji), sarlavha, pastki matn, o'ngdagi qiymat
export function Row({
  icon: Icon,
  iconClass = "bg-primary text-primary-foreground",
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  chevron,
}: {
  icon?: LucideIcon
  iconClass?: string
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  chevron?: boolean
}) {
  const body = (
    <>
      {leading ??
        (Icon && (
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", iconClass)}>
            <Icon className="size-5" />
          </span>
        ))}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px]">{title}</span>
        {subtitle && <span className="block truncate text-[14px] text-muted-foreground">{subtitle}</span>}
      </span>
      {trailing !== undefined && trailing !== null && (
        <span className="shrink-0 text-[16px] text-muted-foreground">{trailing}</span>
      )}
      {(chevron ?? !!onClick) && <ChevronRight className="size-5 shrink-0 text-muted-foreground/50" />}
    </>
  )
  const cls = "flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left"
  if (!onClick) return <div className={cls}>{body}</div>
  return (
    <button
      type="button"
      onClick={() => {
        haptic.tap()
        onClick()
      }}
      className={cn(cls, "transition-colors active:bg-muted/70")}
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
      className="grid gap-1 rounded-2xl bg-muted p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          data-silent
          onClick={() => {
            haptic.select()
            onChange(o.value)
          }}
          className={cn(
            "h-10 rounded-xl text-[15px] font-medium transition-all",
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
    <span className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", pillStyles[status])}>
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
    <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={style} />
  ) : (
    <div
      className="grid shrink-0 place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground"
      style={{ ...style, fontSize: size * 0.36 }}
    >
      {initials}
    </div>
  )
}