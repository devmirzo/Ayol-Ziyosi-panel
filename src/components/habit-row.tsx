import { Check, Flame, Pause, X } from "lucide-react"
import { daysLabel, hhmm } from "@/lib/dates"
import { iconForHabit } from "@/lib/habit-utils"
import type { Habit } from "@/lib/habits-data"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

export type RowState = "done" | "missed" | "none" | "off" | "paused"

// Odat qatori: chapda belgilash doirasi, o'rtada nom (bossa, tafsilot ochiladi), o'ngda streak
export function HabitRow({
  habit, state, streak, onToggle, onOpen, showDays,
}: {
  habit: Habit
  state: RowState
  streak: number
  onToggle?: () => void
  onOpen: () => void
  showDays?: boolean
}) {
  const Icon = iconForHabit(habit.title)
  const canToggle = !!onToggle && state !== "off" && state !== "paused"
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <button
        type="button"
        disabled={!canToggle}
        aria-label="Belgilash"
        onClick={() => {
          haptic.tap()
          onToggle?.()
        }}
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full border-2 transition-all",
          state === "done" && "border-success bg-success text-success-foreground",
          state === "missed" && "border-destructive bg-destructive text-white",
          state === "none" && "border-border active:scale-90",
          (state === "off" || state === "paused") && "border-border/50 text-muted-foreground"
        )}
      >
        {state === "done" && <Check className="size-4" strokeWidth={3} />}
        {state === "missed" && <X className="size-4" strokeWidth={3} />}
        {state === "paused" && <Pause className="size-3.5" />}
      </button>

      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
          <Icon className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate text-[15px]",
              state === "done" && "text-muted-foreground line-through",
              state === "paused" && "text-muted-foreground"
            )}
          >
            {habit.title}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {hhmm(habit.remind_at)}
            {showDays ? ` · ${daysLabel(habit.days_of_week)}` : ""}
          </span>
        </span>
        {streak > 0 && (
          <span className="flex shrink-0 items-center gap-0.5 text-sm font-medium">
            <Flame className="size-4 text-warning" />
            {streak}
          </span>
        )}
      </button>
    </div>
  )
}