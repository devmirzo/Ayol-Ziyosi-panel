import { useEffect, useState } from "react"
import { CalendarDays, Clock, Loader2, PenLine, Smile } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { DAY_SHORT, hhmm } from "@/lib/dates"
import { emojiForTitle, HABIT_EMOJIS } from "@/lib/habit-utils"
import { type Habit, useSaveHabit } from "@/lib/habits-data"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

const ALL = [1, 2, 3, 4, 5, 6, 7]

export function HabitForm({
  open, onOpenChange, habit,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  habit: Habit | null
}) {
  const save = useSaveHabit()
  const [title, setTitle] = useState("")
  const [time, setTime] = useState("08:00")
  const [days, setDays] = useState<number[]>(ALL)
  const [icon, setIcon] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTitle(habit?.title ?? "")
    setTime(habit ? hhmm(habit.remind_at) : "08:00")
    setDays(habit?.days_of_week ?? ALL)
    setIcon(habit?.icon ?? null)
  }, [open, habit])

  const shown = icon ?? emojiForTitle(title)
  const valid =
    title.trim().length >= 1 && title.trim().length <= 100 && /^\d{2}:\d{2}$/.test(time) && days.length > 0

  const toggleDay = (d: number) => {
    haptic.select()
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]))
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[92svh]">
        <div className="space-y-5 overflow-y-auto px-5 pb-6 pt-2 safe-bottom">
          <div className="flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-2xl bg-muted/70 text-[32px]">{shown}</span>
            <div>
              <DrawerTitle className="text-[22px] font-bold">
                {habit ? "Odatni tahrirlash" : "Yangi odat"}
              </DrawerTitle>
              <DrawerDescription className="text-[15px]">Bot shu vaqtda sizga eslatma yuboradi</DrawerDescription>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[15px] font-medium">
              <PenLine className="size-4 text-muted-foreground" /> Nomi
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: Suv ichish, Bomdod namozi, Kitob o'qish"
              maxLength={100}
              className="h-12 rounded-2xl text-[17px]"
            />
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[15px] font-medium">
              <Smile className="size-4 text-muted-foreground" /> Belgi
            </label>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              <button
                type="button"
                onClick={() => setIcon(null)}
                className={cn(
                  "h-12 shrink-0 rounded-2xl px-4 text-[15px] font-medium transition-colors",
                  icon === null ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                Avto
              </button>
              {HABIT_EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setIcon(e)}
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-2xl text-[26px] transition-all",
                    icon === e ? "bg-secondary ring-2 ring-primary" : "bg-muted/60"
                  )}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[15px] font-medium">
              <Clock className="size-4 text-muted-foreground" /> Eslatma vaqti (Toshkent)
            </label>
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-12 rounded-2xl text-[17px]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-[15px] font-medium">
                <CalendarDays className="size-4 text-muted-foreground" /> Kunlar
              </label>
              <button
                type="button"
                onClick={() => setDays(days.length === 7 ? [1] : ALL)}
                className="h-9 text-[15px] font-medium text-tint"
              >
                {days.length === 7 ? "Tozalash" : "Har kuni"}
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_SHORT.map((label, i) => {
                const on = days.includes(i + 1)
                return (
                  <button
                    key={label}
                    type="button"
                    data-silent
                    onClick={() => toggleDay(i + 1)}
                    className={cn(
                      "grid h-12 place-items-center rounded-2xl text-[15px] font-medium transition-colors",
                      on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button variant="secondary" className="h-13 rounded-2xl text-[17px]" onClick={() => onOpenChange(false)}>
              Bekor qilish
            </Button>
            <Button
              className="h-13 rounded-2xl text-[17px]"
              disabled={!valid || save.isPending}
              onClick={() =>
                save.mutate(
                  {
                    id: habit?.id,
                    title: title.trim(),
                    remind_at: time,
                    days_of_week: [...days].sort(),
                    icon,
                  },
                  { onSuccess: () => onOpenChange(false) }
                )
              }
            >
              {save.isPending && <Loader2 className="size-4 animate-spin" />}
              Saqlash
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}