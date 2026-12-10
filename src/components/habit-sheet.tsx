import { useRef, useState } from "react"
import {
  CalendarCheck, Check, Flame, Pause, Pencil, Play, Trash2, Trophy, X, type LucideIcon,
} from "lucide-react"
import { Segmented } from "@/components/ios"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { addDays, dateOfTs, daysLabel, hhmm, isoDow, tashkentDate } from "@/lib/dates"
import { iconForHabit } from "@/lib/habit-utils"
import {
  type Habit, useDeleteHabit, useHabits, useLogs, useSetLog, useStreakMap, useToggleActive,
} from "@/lib/habits-data"
import { cn } from "@/lib/utils"

type Mark = "done" | "missed" | "none"

function Stat({ icon: Icon, label, value, tone }: {
  icon: LucideIcon
  label: string
  value: string
  tone: string
}) {
  return (
    <div className="rounded-2xl bg-muted/60 p-3 text-center">
      <span className={cn("mx-auto grid size-8 place-items-center rounded-full", tone)}>
        <Icon className="size-4" />
      </span>
      <p className="mt-1.5 text-lg font-bold leading-none">{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
    </div>
  )
}

export function HabitSheet({
  habitId, onClose, onEdit,
}: {
  habitId: string | null
  onClose: () => void
  onEdit: (h: Habit) => void
}) {
  const { data: habits } = useHabits()
  const { data: logs } = useLogs(28)
  const streaks = useStreakMap()
  const setLog = useSetLog()
  const toggle = useToggleActive()
  const remove = useDeleteHabit()
  const [confirm, setConfirm] = useState(false)

  // Yopilish animatsiyasida ichki mazmun yo'qolib qolmasligi uchun oxirgisini eslab qolamiz
  const last = useRef<Habit | null>(null)
  const current = habits?.find((h) => h.id === habitId) ?? null
  if (current) last.current = current
  const habit = current ?? last.current

  const today = tashkentDate()
  const logMap = new Map<string, boolean>()
  if (habit) {
    ;(logs ?? []).filter((l) => l.habit_id === habit.id).forEach((l) => logMap.set(l.log_date, l.done))
  }

  const created = habit ? dateOfTs(habit.created_at) : today
  const scheduled = (d: string) =>
    !!habit && d >= created && d <= today && habit.days_of_week.includes(isoDow(d))

  let sch = 0
  let dn = 0
  for (let i = 0; i < 28; i++) {
    const d = addDays(today, -i)
    if (scheduled(d)) {
      sch++
      if (logMap.get(d) === true) dn++
    }
  }
  const pct = sch ? Math.round((dn * 100) / sch) : null
  const st = habit ? streaks.get(habit.id) : undefined
  const mark: Mark = logMap.get(today) === true ? "done" : logMap.get(today) === false ? "missed" : "none"
  const scheduledToday = !!habit && habit.is_active && habit.days_of_week.includes(isoDow(today))
  const Icon = iconForHabit(habit?.title ?? "")
  const days14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))

  return (
    <>
      <Drawer open={!!current} onOpenChange={(o) => !o && onClose()}>
        <DrawerContent className="max-h-[92svh]">
          {habit && (
            <div className="space-y-5 overflow-y-auto px-5 pb-6 pt-2 safe-bottom">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
                  <Icon className="size-6" />
                </span>
                <div className="min-w-0">
                  <DrawerTitle className="truncate text-xl font-semibold">{habit.title}</DrawerTitle>
                  <DrawerDescription>
                    {hhmm(habit.remind_at)} · {daysLabel(habit.days_of_week)}
                    {!habit.is_active && " · to'xtatilgan"}
                  </DrawerDescription>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Stat icon={Flame} label="Joriy streak" value={`${st?.current_streak ?? 0}`} tone="bg-warning text-warning-foreground" />
                <Stat icon={Trophy} label="Eng uzun" value={`${st?.longest_streak ?? 0}`} tone="bg-primary text-primary-foreground" />
                <Stat icon={CalendarCheck} label="28 kun" value={pct === null ? "—" : `${pct}%`} tone="bg-brand text-brand-foreground" />
              </div>

              {scheduledToday && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Bugun</p>
                  <Segmented<Mark>
                    value={mark}
                    onChange={(v) =>
                      setLog.mutate({
                        habitId: habit.id,
                        date: today,
                        done: v === "done" ? true : v === "missed" ? false : null,
                      })
                    }
                    options={[
                      { value: "done", label: "Bajarildi" },
                      { value: "missed", label: "Bajarilmadi" },
                      { value: "none", label: "Belgisiz" },
                    ]}
                  />
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium">Oxirgi 14 kun</p>
                <div className="grid grid-cols-7 gap-y-2">
                  {days14.map((d) => {
                    const v = logMap.get(d)
                    const sched = scheduled(d)
                    return (
                      <div key={d} className="flex flex-col items-center gap-1">
                        <span
                          className={cn(
                            "grid size-8 place-items-center rounded-full text-xs",
                            v === true && "bg-success text-success-foreground",
                            v === false && "bg-destructive/90 text-white",
                            v === undefined && sched && "border-2 border-dashed border-border",
                            !sched && v === undefined && "bg-muted/60",
                            d === today && "ring-2 ring-primary ring-offset-2 ring-offset-card"
                          )}
                        >
                          {v === true && <Check className="size-4" strokeWidth={3} />}
                          {v === false && <X className="size-4" strokeWidth={3} />}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{Number(d.slice(8))}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <Button variant="secondary" className="h-12 flex-col gap-0.5 rounded-xl text-xs" onClick={() => onEdit(habit)}>
                  <Pencil className="size-4" /> Tahrirlash
                </Button>
                <Button
                  variant="secondary"
                  className="h-12 flex-col gap-0.5 rounded-xl text-xs"
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ id: habit.id, is_active: !habit.is_active })}
                >
                  {habit.is_active ? <Pause className="size-4" /> : <Play className="size-4" />}
                  {habit.is_active ? "To'xtatish" : "Davom ettirish"}
                </Button>
                <Button
                  variant="secondary"
                  className="h-12 flex-col gap-0.5 rounded-xl text-xs text-destructive"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 className="size-4" /> O'chirish
                </Button>
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Odat o'chirilsinmi?</AlertDialogTitle>
            <AlertDialogDescription>
              «{habit?.title}» odati va uning barcha tarixi o'chadi. Buni qaytarib bo'lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                habit &&
                remove.mutate(habit.id, {
                  onSuccess: () => {
                    setConfirm(false)
                    onClose()
                  },
                })
              }
            >
              O'chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}