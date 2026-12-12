import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import {
  Activity, BadgeCheck, CalendarX, Clock, FileClock, Hourglass, Wallet, type LucideIcon,
} from "lucide-react"
import { Row, Section } from "@/components/ios"
import { Skeleton } from "@/components/ui/skeleton"
import { addDays, daysLeft, tashkentDate } from "@/lib/dates"
import { money } from "@/lib/format"
import { supabase } from "@/lib/supabase"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type Dash = {
  members_total: number
  active: number
  expired: number
  pending: number
  banned: number
  revenue_month: number
  pending_registrations: number
  activity_30d: { d: string; n: number }[]
}

function Tile({ icon: Icon, label, value, tone, onClick }: {
  icon: LucideIcon
  label: string
  value: string
  tone: string
  onClick?: () => void
}) {
  const Tag = onClick ? "button" : "div"
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={
        onClick
          ? () => {
              haptic.tap()
              onClick()
            }
          : undefined
      }
      className={cn(
        "rounded-2xl bg-card p-4 text-left shadow-sm ring-1 ring-border/60",
        onClick && "transition-transform active:scale-[0.98]"
      )}
    >
      <span className={cn("grid size-9 place-items-center rounded-full", tone)}>
        <Icon className="size-[18px]" />
      </span>
      <p className="mt-3 text-2xl font-bold leading-none">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </Tag>
  )
}

export default function AdminDashboard() {
  const navigate = useNavigate()

  const dash = useQuery({
    queryKey: ["admin-dash"],
    queryFn: async (): Promise<Dash> => {
      const { data, error } = await supabase.rpc("admin_dashboard")
      if (error) throw error
      return data as Dash
    },
  })

  const expiring = useQuery({
    queryKey: ["admin-expiring"],
    queryFn: async () => {
      const now = new Date()
      const { data, error } = await supabase
        .from("members")
        .select("id,full_name,username,subscription_until")
        .eq("role", "member")
        .eq("status", "active")
        .gt("subscription_until", now.toISOString())
        .lte("subscription_until", new Date(now.getTime() + 3 * 86_400_000).toISOString())
        .order("subscription_until")
        .limit(20)
      if (error) throw error
      return data as { id: string; full_name: string; username: string | null; subscription_until: string }[]
    },
  })

  if (dash.isLoading || !dash.data) {
    return (
      <div className="space-y-3 px-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    )
  }

  const d = dash.data
  const today = tashkentDate()
  const byDay = new Map(d.activity_30d.map((a) => [a.d, a.n]))
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29))
  const max = Math.max(1, ...days.map((x) => byDay.get(x) ?? 0))
  const total = days.reduce((s, x) => s + (byDay.get(x) ?? 0), 0)

  return (
    <div className="space-y-5 pb-4">
      <div className="grid grid-cols-2 gap-3 px-4">
        <Tile icon={BadgeCheck} label="Faol a'zolar" value={`${d.active}`} tone="bg-success text-success-foreground" />
        <Tile icon={CalendarX} label="Muddati tugagan" value={`${d.expired}`} tone="bg-warning text-warning-foreground" />
        <Tile icon={Hourglass} label="Tasdiqlanmagan" value={`${d.pending}`} tone="bg-muted text-muted-foreground" />
        <Tile
          icon={FileClock}
          label="Kutilayotgan arizalar"
          value={`${d.pending_registrations}`}
          tone="bg-primary text-primary-foreground"
          onClick={() => navigate("/admin/applications")}
        />
      </div>

      <div className="px-4">
        <div className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
          <span className="grid size-11 place-items-center rounded-full bg-brand text-brand-foreground">
            <Wallet className="size-5" />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">Shu oydagi tushum</p>
            <p className="text-2xl font-bold leading-tight">{money(d.revenue_month)} so'm</p>
          </div>
        </div>
      </div>

      <Section title="Odatlar faolligi (30 kun)">
        <div className="p-4">
          <div className="flex h-24 items-end gap-[3px]">
            {days.map((day) => {
              const n = byDay.get(day) ?? 0
              return (
                <div key={day} className="flex h-full flex-1 items-end">
                  <div
                    className={cn("w-full rounded-t-sm", n > 0 ? "bg-primary" : "bg-muted")}
                    style={{ height: n > 0 ? `${Math.max((n / max) * 100, 6)}%` : "4%" }}
                  />
                </div>
              )
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>30 kun oldin</span>
            <span className="flex items-center gap-1">
              <Activity className="size-3.5" /> jami {total} ta belgi
            </span>
            <span>bugun</span>
          </div>
        </div>
      </Section>

      <Section title="Tez orada muddati tugaydi" footer="3 kun ichida tugaydigan faol a'zolar.">
        {(expiring.data ?? []).length === 0 ? (
          <Row icon={BadgeCheck} iconClass="bg-success text-success-foreground" title="Hozircha hech kim yo'q" />
        ) : (
          (expiring.data ?? []).map((m) => {
            const left = daysLeft(m.subscription_until)
            return (
              <Row
                key={m.id}
                icon={Clock}
                iconClass="bg-warning text-warning-foreground"
                title={m.full_name}
                subtitle={m.username ? `@${m.username}` : undefined}
                trailing={left !== null && left <= 0 ? "bugun" : `${left} kun`}
              />
            )
          })
        )}
      </Section>
    </div>
  )
}