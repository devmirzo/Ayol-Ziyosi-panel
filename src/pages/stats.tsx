import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  CalendarDays, ChartColumn, CheckCheck, Flame, Plus, TrendingUp, Trophy, type LucideIcon,
} from "lucide-react"
import { PageHeader, Row, Section } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { addDays, dateOfTs, DAY_SHORT, isoDow, tashkentDate } from "@/lib/dates"
import { iconForHabit } from "@/lib/habit-utils"
import { useHabits, useLogs, useStreakMap } from "@/lib/habits-data"
import { cn } from "@/lib/utils"

function Tile({ icon: Icon, label, value, tone }: {
  icon: LucideIcon
  label: string
  value: string
  tone: string
}) {
  return (
    <div className="rounded-2xl bg-card p-3 text-center shadow-sm ring-1 ring-border/60">
      <span className={cn("mx-auto grid size-9 place-items-center rounded-full", tone)}>
        <Icon className="size-[18px]" />
      </span>
      <p className="mt-2 text-xl font-bold leading-none">{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
    </div>
  )
}

export default function StatsPage() {
  const navigate = useNavigate()
  const today = tashkentDate()
  const { data: habits, isLoading } = useHabits()
  const { data: logs } = useLogs(84)
  const streaks = useStreakMap()

  const model = useMemo(() => {
    const hs = (habits ?? []).filter((h) => h.is_active)
    const done = new Set<string>()
    let totalDone = 0
    for (const l of logs ?? []) {
      if (l.done) {
        done.add(`${l.habit_id}|${l.log_date}`)
        totalDone++
      }
    }
    const created = new Map(hs.map((h) => [h.id, dateOfTs(h.created_at)]))
    // Kun bo'yicha: nechta odat rejada bo'lgan va nechtasi bajarilgan
    const day = (d: string) => {
      if (d > today) return { sched: 0, dn: 0, future: true }
      let sched = 0
      let dn = 0
      for (const h of hs) {
        if (d >= created.get(h.id)! && h.days_of_week.includes(isoDow(d))) {
          sched++
          if (done.has(`${h.id}|${d}`)) dn++
        }
      }
      return { sched, dn, future: false }
    }
    const habitPct = (id: string, days: number[], from: number) => {
      let s = 0
      let n = 0
      for (let i = 0; i < from; i++) {
        const d = addDays(today, -i)
        if (d >= created.get(id)! && days.includes(isoDow(d))) {
          s++
          if (done.has(`${id}|${d}`)) n++
        }
      }
      return s ? Math.round((n * 100) / s) : null
    }
    return { hs, day, totalDone, habitPct }
  }, [habits, logs, today])

  const monday = addDays(today, -(isoDow(today) - 1))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const weekStats = week.map((d) => ({ d, ...model.day(d) }))
  const wSched = weekStats.reduce((s, w) => s + w.sched, 0)
  const wDone = weekStats.reduce((s, w) => s + w.dn, 0)
  const weekPct = wSched ? Math.round((wDone * 100) / wSched) : null
  const bestLongest = Math.max(0, ...[...streaks.values()].map((s) => s.longest_streak))

  const weekStarts = Array.from({ length: 12 }, (_, i) => addDays(monday, -7 * (11 - i)))
  const cellStyle = (d: string) => {
    const s = model.day(d)
    if (s.future) return { cls: "bg-transparent", opacity: 1 }
    if (s.sched === 0) return { cls: "bg-muted/40", opacity: 1 }
    const r = s.dn / s.sched
    if (r === 0) return { cls: "bg-muted", opacity: 1 }
    return { cls: "bg-primary", opacity: r <= 0.34 ? 0.3 : r <= 0.67 ? 0.55 : r < 1 ? 0.8 : 1 }
  }

  if (isLoading) {
    return (
      <>
        <PageHeader title="Natijalar" />
        <div className="space-y-3 px-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </>
    )
  }

  if (model.hs.length === 0) {
    return (
      <>
        <PageHeader title="Natijalar" />
        <div className="px-4">
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <ChartColumn className="size-7" />
            </span>
            <p className="mt-3 font-semibold">Hali natija yo'q</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Odat qo'shib, belgilab boring. Haftalik va 12 haftalik natijalar shu yerda chiqadi.
            </p>
            <Button className="mt-4 rounded-full" onClick={() => navigate("/habits", { state: { add: true } })}>
              <Plus className="size-4" /> Odat qo'shish
            </Button>
          </div>
        </div>
      </>
    )
  }

  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="Natijalar" subtitle="Oxirgi 12 hafta" />

      <div className="grid grid-cols-3 gap-2 px-4">
        <Tile icon={TrendingUp} label="Bu hafta" value={weekPct === null ? "—" : `${weekPct}%`} tone="bg-primary text-primary-foreground" />
        <Tile icon={Trophy} label="Eng uzun streak" value={`${bestLongest}`} tone="bg-warning text-warning-foreground" />
        <Tile icon={CheckCheck} label="Bajarilgan" value={`${model.totalDone}`} tone="bg-success text-success-foreground" />
      </div>

      <Section title="Bu hafta">
        <div className="p-4">
          <div className="flex items-end justify-between gap-2">
            {weekStats.map((w, i) => {
              const ratio = w.sched ? w.dn / w.sched : 0
              return (
                <div key={w.d} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-24 w-full items-end overflow-hidden rounded-lg bg-muted/60">
                    <div
                      className={cn("w-full rounded-lg bg-primary transition-all duration-500", w.future && "opacity-0")}
                      style={{ height: `${w.sched ? Math.max(ratio * 100, 8) : 0}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[11px]",
                      w.d === today ? "font-semibold text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {DAY_SHORT[i]}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </Section>

      <Section title="12 haftalik xarita" footer="Rang qancha to'q bo'lsa, o'sha kuni shuncha ko'p odat bajarilgan.">
        <div className="p-4">
          <div className="space-y-1">
            {Array.from({ length: 7 }, (_, j) => (
              <div key={j} className="grid items-center gap-1" style={{ gridTemplateColumns: "1.5rem repeat(12, minmax(0, 1fr))" }}>
                <span className="text-[10px] text-muted-foreground">{j % 2 === 0 ? DAY_SHORT[j] : ""}</span>
                {weekStarts.map((ws) => {
                  const d = addDays(ws, j)
                  const c = cellStyle(d)
                  return (
                    <span
                      key={d}
                      className={cn(
                        "aspect-square rounded-[5px]",
                        c.cls,
                        d === today && "ring-2 ring-foreground/50"
                      )}
                      style={{ opacity: c.opacity }}
                    />
                  )
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
            Kam
            {[0.3, 0.55, 0.8, 1].map((o) => (
              <span key={o} className="size-3 rounded-[4px] bg-primary" style={{ opacity: o }} />
            ))}
            Ko'p
          </div>
        </div>
      </Section>

      <Section title="Odatlar bo'yicha">
        {model.hs.map((h) => {
          const Icon = iconForHabit(h.title)
          const s = streaks.get(h.id)
          const pct = model.habitPct(h.id, h.days_of_week, 28)
          return (
            <Row
              key={h.id}
              icon={Icon}
              iconClass="bg-secondary text-secondary-foreground"
              title={h.title}
              subtitle={`Eng uzun: ${s?.longest_streak ?? 0} kun · 28 kun: ${pct === null ? "—" : `${pct}%`}`}
              trailing={
                (s?.current_streak ?? 0) > 0 ? (
                  <span className="flex items-center gap-0.5 font-medium text-foreground">
                    <Flame className="size-4 text-warning" />
                    {s?.current_streak}
                  </span>
                ) : (
                  <CalendarDays className="size-4 text-muted-foreground/50" />
                )
              }
            />
          )
        })}
      </Section>
    </div>
  )
}