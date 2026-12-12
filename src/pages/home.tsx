import { useMemo, useState, type ReactNode } from "react"
import { CalendarClock, CalendarOff, Crown, Flame, Lock, Plus, type LucideIcon } from "lucide-react"
import { HabitCard } from "@/components/habit-card"
import { HabitForm } from "@/components/habit-form"
import { HabitSheet } from "@/components/habit-sheet"
import { ProgressRing } from "@/components/progress-ring"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { type DayState, WeekStrip } from "@/components/week-strip"
import { isEntitled, isStaff } from "@/lib/access"
import { type Me, useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"
import {
  addDays, dateOfTs, daysLabel, daysLeft, hhmm, isoDow, prettyDate, tashkentDate, tashkentHour,
} from "@/lib/dates"
import { dateUz } from "@/lib/format"
import { type Habit, useHabits, useLogs, useSetLog, useStreakMap } from "@/lib/habits-data"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

function greeting(): string {
  const h = tashkentHour()
  if (h < 5) return "Xayrli tun"
  if (h < 12) return "Xayrli tong"
  if (h < 18) return "Xayrli kun"
  return "Xayrli kech"
}

function Banner({ icon: Icon, tone, title, text, action }: {
  icon: LucideIcon
  tone: string
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="px-4">
      <div className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-sm">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", tone)}>
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold">{title}</p>
          <p className="truncate text-[14px] text-muted-foreground">{text}</p>
        </div>
        {action}
      </div>
    </div>
  )
}

function MembershipBanner({ me }: { me: Me }) {
  if (isStaff(me)) {
    return <Banner icon={Crown} tone="bg-warning text-warning-foreground" title="Administrator" text="Muddat cheklanmagan" />
  }
  if (!isEntitled(me)) {
    return (
      <Banner
        icon={Lock}
        tone="bg-muted text-muted-foreground"
        title="A'zolik faol emas"
        text={me.status === "expired" ? "Muddatingiz tugagan. Davom etish uchun chek yuboring." : "Boshlash uchun botda to'lov chekini yuboring."}
        action={<Button size="sm" className="h-10 rounded-full" onClick={openBot}>Botga o'tish</Button>}
      />
    )
  }
  const left = daysLeft(me.subscription_until)
  const soon = left !== null && left <= 3
  if (!soon) return null // faol va uzoq muddatli bo'lsa, ortiqcha joy egallamaydi
  return (
    <Banner
      icon={CalendarClock}
      tone="bg-warning text-warning-foreground"
      title={`${left} kun qoldi`}
      text={`${dateUz(me.subscription_until)} gacha`}
      action={<Button size="sm" className="h-10 rounded-full" onClick={openBot}>Uzaytirish</Button>}
    />
  )
}

export default function HomePage() {
  const me = useMe()
  const entitled = isEntitled(me)
  const today = tashkentDate()
  const [selected, setSelected] = useState(today)
  const { data: habits, isLoading } = useHabits()
  const { data: logs } = useLogs(28)
  const streaks = useStreakMap()
  const setLog = useSetLog()
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const dayList = (d: string) =>
    (habits ?? []).filter((h) => h.is_active && h.days_of_week.includes(isoDow(d)) && dateOfTs(h.created_at) <= d)

  const todays = dayList(selected)
  const logMap = new Map<string, boolean>(
    (logs ?? []).filter((l) => l.log_date === selected).map((l) => [l.habit_id, l.done])
  )
  const done = todays.filter((h) => logMap.get(h.id) === true).length
  const total = todays.length
  const pct = total ? Math.round((done * 100) / total) : 0
  const best = Math.max(0, ...[...streaks.values()].map((s) => s.current_streak))

  // Hafta kalendari uchun: oxirgi 21 kunda har kun qanday yakunlangan
  const status = useMemo(() => {
    const m = new Map<string, DayState>()
    const hs = (habits ?? []).filter((h) => h.is_active)
    const doneSet = new Set((logs ?? []).filter((l) => l.done).map((l) => `${l.habit_id}|${l.log_date}`))
    for (let i = 0; i < 21; i++) {
      const d = addDays(today, -i)
      const sched = hs.filter((h) => h.days_of_week.includes(isoDow(d)) && dateOfTs(h.created_at) <= d)
      if (!sched.length) {
        m.set(d, "none")
        continue
      }
      const n = sched.filter((h) => doneSet.has(`${h.id}|${d}`)).length
      m.set(d, n === sched.length ? "all" : n > 0 ? "some" : "none")
    }
    return m
  }, [habits, logs, today])

  const toggle = (h: Habit) => {
    if (logMap.get(h.id) === true) {
      haptic.undo()
      setLog.mutate({ habitId: h.id, date: selected, done: null })
      return
    }
    if (done + 1 === total) haptic.celebrate()
    else haptic.done()
    setLog.mutate({ habitId: h.id, date: selected, done: true })
  }

  return (
    <div className="space-y-5 pb-4">
      <header className="px-5 pt-1">
        <p className="text-[15px] text-muted-foreground">{prettyDate(today)}</p>
        <h1 className="text-[30px] font-bold leading-tight tracking-tight">
          {greeting()}, {me.full_name.split(" ")[0]} 👋
        </h1>
      </header>

      <MembershipBanner me={me} />

      {entitled && (
        <>
          {isLoading ? (
            <div className="space-y-3 px-4">
              <Skeleton className="h-28 rounded-3xl" />
              <Skeleton className="h-20 rounded-3xl" />
              <Skeleton className="h-20 rounded-3xl" />
            </div>
          ) : (habits ?? []).length === 0 ? (
            <div className="px-4">
              <div className="rounded-3xl bg-card p-7 text-center shadow-sm">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary text-[34px]">🌱</span>
                <p className="mt-3 text-[19px] font-semibold">Birinchi odatingizni qo'shing</p>
                <p className="mt-1 text-[15px] text-muted-foreground">
                  Namoz, suv ichish, piyoda yurish, kitob o'qish. Bot vaqtida eslatadi.
                </p>
                <Button className="mt-4 h-12 rounded-full px-6 text-[17px]" onClick={() => { setEditing(null); setFormOpen(true) }}>
                  <Plus className="size-5" /> Odat qo'shish
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="px-4">
                <div className="flex items-center gap-4 rounded-3xl bg-primary/20 p-5">
                  <ProgressRing value={total ? done / total : 0} size={84} stroke={9}>
                    <span className="text-[20px] font-bold">{pct}%</span>
                  </ProgressRing>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[19px] font-semibold">
                      {selected === today ? "Bugungi maqsad" : prettyDate(selected)}
                    </p>
                    <p className="text-[15px] text-muted-foreground">
                      {total === 0 ? "Bu kuni rejada odat yo'q" : `${done} / ${total} bajarildi`}
                    </p>
                  </div>
                  {best > 0 && (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-2 text-[18px] font-bold shadow-sm">
                      <Flame className="size-5 text-warning" /> {best}
                    </span>
                  )}
                </div>
              </div>

              <section className="space-y-2">
                <div className="flex items-center justify-between px-5">
                  <h2 className="text-[22px] font-bold">{selected === today ? "Bugun" : "Tanlangan kun"}</h2>
                </div>
                <WeekStrip selected={selected} onSelect={setSelected} status={status} />
              </section>

              {total === 0 ? (
                <div className="px-4">
                  <div className="flex items-center justify-center gap-2 rounded-3xl bg-card p-6 text-[15px] text-muted-foreground shadow-sm">
                    <CalendarOff className="size-5" /> Bu kuni rejalashtirilgan odat yo'q
                  </div>
                </div>
              ) : (
                <section className="space-y-3 px-4">
                  <h2 className="px-1 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
                    Odatlar
                  </h2>
                  {todays.map((h) => {
                    const v = logMap.get(h.id)
                    return (
                      <HabitCard
                        key={h.id}
                        habit={h}
                        streak={streaks.get(h.id)?.current_streak ?? 0}
                        state={v === true ? "done" : v === false ? "missed" : "none"}
                        subtitle={`${hhmm(h.remind_at)} · ${daysLabel(h.days_of_week)}`}
                        onToggle={() => toggle(h)}
                        onOpen={() => setOpenId(h.id)}
                      />
                    )
                  })}
                </section>
              )}
            </>
          )}
        </>
      )}

      <HabitSheet
        habitId={openId}
        onClose={() => setOpenId(null)}
        onEdit={(h) => {
          setOpenId(null)
          setEditing(h)
          setFormOpen(true)
        }}
      />
      <HabitForm open={formOpen} onOpenChange={setFormOpen} habit={editing} />
    </div>
  )
}