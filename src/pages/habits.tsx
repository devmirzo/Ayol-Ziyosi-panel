import { useState } from "react"
import { AlarmClock, ArrowDownAZ, Clock, Flame, ListChecks, Lock, Plus, Search, type LucideIcon } from "lucide-react"
import { HabitCard, type CardState } from "@/components/habit-card"
import { HabitForm } from "@/components/habit-form"
import { HabitSheet } from "@/components/habit-sheet"
import { PageHeader } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { isEntitled } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"
import { daysLabel, hhmm, isoDow, tashkentDate } from "@/lib/dates"
import { type Habit, useHabits, useLogs, useSetLog, useStreakMap } from "@/lib/habits-data"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type Tab = "active" | "archive"
type Sort = "streak" | "az" | "new" | "time"

const SORTS: { value: Sort; label: string; icon: LucideIcon }[] = [
  { value: "streak", label: "Streak", icon: Flame },
  { value: "az", label: "A–Z", icon: ArrowDownAZ },
  { value: "new", label: "Eng yangi", icon: Clock },
  { value: "time", label: "Vaqt", icon: AlarmClock },
]

export default function HabitsPage() {
  const me = useMe()
  const { data: habits, isLoading } = useHabits()
  const { data: logs } = useLogs(28)
  const streaks = useStreakMap()
  const setLog = useSetLog()
  const [tab, setTab] = useState<Tab>("active")
  const [sort, setSort] = useState<Sort>("time")
  const [q, setQ] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  if (!isEntitled(me)) {
    return (
      <>
        <PageHeader title="Odatlar" />
        <div className="px-4">
          <div className="rounded-3xl bg-card p-7 text-center shadow-sm">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-muted text-muted-foreground">
              <Lock className="size-8" />
            </span>
            <p className="mt-3 text-[19px] font-semibold">Odatlar faqat faol a'zolar uchun</p>
            <p className="mt-1 text-[15px] text-muted-foreground">
              A'zolikni faollashtirish uchun botda to'lov chekini yuboring.
            </p>
            <Button className="mt-4 h-12 rounded-full px-6 text-[17px]" onClick={openBot}>Botga o'tish</Button>
          </div>
        </div>
      </>
    )
  }

  const today = tashkentDate()
  const dow = isoDow(today)
  const todayLogs = new Map<string, boolean>(
    (logs ?? []).filter((l) => l.log_date === today).map((l) => [l.habit_id, l.done])
  )
  const all = habits ?? []
  const activeCount = all.filter((h) => h.is_active).length
  const archiveCount = all.length - activeCount
  const streakOf = (h: Habit) => streaks.get(h.id)?.current_streak ?? 0

  const term = q.trim().toLowerCase()
  const list = all
    .filter((h) => (tab === "active" ? h.is_active : !h.is_active))
    .filter((h) => !term || h.title.toLowerCase().includes(term))
    .sort((a, b) => {
      if (sort === "streak") return streakOf(b) - streakOf(a)
      if (sort === "az") return a.title.localeCompare(b.title)
      if (sort === "new") return b.created_at.localeCompare(a.created_at)
      return a.remind_at.localeCompare(b.remind_at)
    })

  const stateOf = (h: Habit): CardState => {
    if (!h.is_active) return "paused"
    if (!h.days_of_week.includes(dow)) return "off"
    const v = todayLogs.get(h.id)
    return v === true ? "done" : v === false ? "missed" : "none"
  }

  const toggle = (h: Habit) => {
    if (todayLogs.get(h.id) === true) {
      haptic.undo()
      setLog.mutate({ habitId: h.id, date: today, done: null })
    } else {
      haptic.done()
      setLog.mutate({ habitId: h.id, date: today, done: true })
    }
  }

  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: "active", label: "Faol", count: activeCount },
    { value: "archive", label: "Arxiv", count: archiveCount },
  ]

  return (
    <div className="space-y-4 pb-4">
      <PageHeader title="Odatlar" />

      <div className="px-4">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              data-silent
              onClick={() => {
                haptic.select()
                setTab(t.value)
              }}
              className={cn(
                "flex h-11 items-center justify-center gap-2 rounded-xl text-[17px] font-medium transition-all",
                tab === t.value ? "bg-card shadow-sm" : "text-muted-foreground"
              )}
            >
              {t.label}
              <span
                className={cn(
                  "grid min-w-6 place-items-center rounded-full px-1.5 text-[13px] font-semibold leading-6",
                  tab === t.value ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground"
                )}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Odat qidirish..."
            className="h-12 rounded-2xl border-0 bg-card pl-11 text-[17px] shadow-sm"
          />
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
        {SORTS.map((s) => (
          <button
            key={s.value}
            type="button"
            data-silent
            onClick={() => {
              haptic.select()
              setSort(s.value)
            }}
            className={cn(
              "flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-medium transition-colors",
              sort === s.value ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground shadow-sm"
            )}
          >
            <s.icon className="size-4" /> {s.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-[76px] rounded-3xl" />
          <Skeleton className="h-[76px] rounded-3xl" />
          <Skeleton className="h-[76px] rounded-3xl" />
        </div>
      ) : list.length === 0 ? (
        <div className="px-4">
          <div className="rounded-3xl bg-card p-7 text-center shadow-sm">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <ListChecks className="size-8" />
            </span>
            <p className="mt-3 text-[17px] font-semibold">
              {all.length === 0 ? "Hali odat yo'q" : term ? "Hech narsa topilmadi" : tab === "archive" ? "Arxiv bo'sh" : "Faol odat yo'q"}
            </p>
            {all.length === 0 && (
              <Button className="mt-4 h-12 rounded-full px-6 text-[17px]" onClick={() => { setEditing(null); setFormOpen(true) }}>
                <Plus className="size-5" /> Odat qo'shish
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 px-4">
          {list.map((h) => (
            <HabitCard
              key={h.id}
              habit={h}
              streak={streakOf(h)}
              state={stateOf(h)}
              subtitle={`${hhmm(h.remind_at)} · ${daysLabel(h.days_of_week)}`}
              onToggle={() => toggle(h)}
              onOpen={() => setOpenId(h.id)}
              onMenu={() => setOpenId(h.id)}
            />
          ))}
        </div>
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