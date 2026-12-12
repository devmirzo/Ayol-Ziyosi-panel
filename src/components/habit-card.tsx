import { Check, EllipsisVertical, Flame, Pause, X } from "lucide-react"
import type { Habit } from "@/lib/habits-data"
import { habitEmoji } from "@/lib/habit-utils"
import { cn } from "@/lib/utils"

export type CardState = "done" | "missed" | "none" | "off" | "paused"

export function HabitCard({
  habit,
  state,
  streak,
  subtitle,
  onToggle,
  onOpen,
  onMenu,
}: {
  habit: Habit
  state: CardState
  streak: number
  subtitle: string
  onToggle?: () => void
  onOpen: () => void
  onMenu?: () => void
}) {
  const canToggle = !!onToggle && state !== "paused" && state !== "off"
  return (
    <div className="press flex items-center gap-1 rounded-3xl bg-card py-2.5 pl-1.5 pr-2.5 shadow-sm">
      {/* data-silent: umumiy "tap" titrashi o'rniga o'zining "done/undo" signali ishlaydi */}
      <button
        type="button"
        data-silent
        disabled={!canToggle}
        aria-label="Belgilash"
        onClick={onToggle}
        className="grid size-12 shrink-0 place-items-center"
      >
        <span
          className={cn(
            "grid size-9 place-items-center rounded-full border-[2.5px] transition-colors",
            state === "done" && "border-success bg-success text-success-foreground",
            state === "missed" && "border-destructive bg-destructive text-white",
            state === "none" && "border-muted-foreground/40",
            (state === "off" || state === "paused") && "border-border text-muted-foreground"
          )}
        >
          {state === "done" && <Check className="animate-pop size-5" strokeWidth={3.5} />}
          {state === "missed" && <X className="size-5" strokeWidth={3.5} />}
          {state === "paused" && <Pause className="size-4" />}
        </span>
      </button>

      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left">
        <span className="text-[32px] leading-none">{habitEmoji(habit)}</span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate text-[18px] font-medium leading-tight",
              state === "done" && "text-muted-foreground line-through decoration-1"
            )}
          >
            {habit.title}
          </span>
          <span className="mt-0.5 block truncate text-[14px] text-muted-foreground">{subtitle}</span>
        </span>
      </button>

      {streak > 0 && (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-warning/20 px-2.5 py-1 text-[15px] font-semibold">
          <Flame className="size-4 text-warning" />
          {streak}
        </span>
      )}
      {onMenu && (
        <button
          type="button"
          aria-label="Menyu"
          onClick={onMenu}
          className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground active:bg-muted"
        >
          <EllipsisVertical className="size-5" />
        </button>
      )}
    </div>
  )
}