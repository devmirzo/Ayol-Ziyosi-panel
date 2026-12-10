import { useState } from "react"
import { useLocation } from "react-router-dom"
import { ListChecks, Lock, Pause, Plus } from "lucide-react"
import { HabitForm } from "@/components/habit-form"
import { HabitRow, type RowState } from "@/components/habit-row"
import { HabitSheet } from "@/components/habit-sheet"
import { PageHeader, Section } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isEntitled } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"
import { isoDow, tashkentDate } from "@/lib/dates"
import { type Habit, useHabits, useLogs, useSetLog, useStreakMap } from "@/lib/habits-data"

export default function HabitsPage() {
  const me = useMe()
  const location = useLocation()
  const { data: habits, isLoading } = useHabits()
  const { data: logs } = useLogs(28)
  const streaks = useStreakMap()
  const setLog = useSetLog()
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [formOpen, setFormOpen] = useState(!!(location.state as { add?: boolean } | null)?.add)

  if (!isEntitled(me)) {
    return (
      <>
        <PageHeader title="Odatlarim" />
        <div className="px-4">
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <Lock className="size-7" />
            </span>
            <p className="mt-3 font-semibold">Odatlar faqat faol a'zolar uchun</p>
            <p className="mt-1 text-sm text-muted-foreground">
              A'zolikni faollashtirish uchun botda to'lov chekini yuboring.
            </p>
            <Button className="mt-4 rounded-full" onClick={openBot}>Botga o'tish</Button>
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
  const active = (habits ?? []).filter((h) => h.is_active)
  const paused = (habits ?? []).filter((h) => !h.is_active)

  const stateOf = (h: Habit): RowState => {
    if (!h.is_active) return "paused"
    if (!h.days_of_week.includes(dow)) return "off"
    const v = todayLogs.get(h.id)
    return v === true ? "done" : v === false ? "missed" : "none"
  }

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const renderRows = (list: Habit[]) =>
    list.map((h) => (
      <HabitRow
        key={h.id}
        habit={h}
        showDays
        streak={streaks.get(h.id)?.current_streak ?? 0}
        state={stateOf(h)}
        onToggle={() =>
          setLog.mutate({ habitId: h.id, date: today, done: todayLogs.get(h.id) === true ? null : true })
        }
        onOpen={() => setOpenId(h.id)}
      />
    ))

  return (
    <div className="space-y-5 pb-4">
      <PageHeader
        title="Odatlarim"
        subtitle={habits ? `${habits.length} ta odat` : undefined}
        action={
          <Button size="icon" className="size-11 rounded-full" onClick={openAdd} aria-label="Odat qo'shish">
            <Plus className="size-5" />
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : (habits ?? []).length === 0 ? (
        <div className="px-4">
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <ListChecks className="size-7" />
            </span>
            <p className="mt-3 font-semibold">Hali odat yo'q</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Birinchi odatingizni qo'shing, bot vaqtida eslatib turadi.
            </p>
            <Button className="mt-4 rounded-full" onClick={openAdd}>
              <Plus className="size-4" /> Odat qo'shish
            </Button>
          </div>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <Section title="Faol" footer="Chapdagi doirani bosib, bugungi odatni belgilang. Nomini bosib tafsilotni oching.">
              {renderRows(active)}
            </Section>
          )}
          {paused.length > 0 && (
            <Section title="To'xtatilgan">
              {renderRows(paused)}
            </Section>
          )}
          {paused.length > 0 && active.length === 0 && (
            <p className="flex items-center justify-center gap-1.5 px-4 text-sm text-muted-foreground">
              <Pause className="size-4" /> Hamma odatlar to'xtatilgan
            </p>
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