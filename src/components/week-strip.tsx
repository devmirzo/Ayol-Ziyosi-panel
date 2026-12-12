import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { addDays, DAY_SHORT, isoDow, tashkentDate } from "@/lib/dates"
import { cn } from "@/lib/utils"

export type DayState = "all" | "some" | "none"

// Hafta kalendari: kunni tanlab, o'sha kundagi odatlarni ko'rish va belgilash (14 kungacha orqaga)
export function WeekStrip({
  selected,
  onSelect,
  status,
}: {
  selected: string
  onSelect: (d: string) => void
  status: Map<string, DayState>
}) {
  const today = tashkentDate()
  const [offset, setOffset] = useState(0)
  const monday = addDays(addDays(today, -(isoDow(today) - 1)), offset * 7)
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const oldest = addDays(today, -14)

  return (
    <div className="flex items-center px-1">
      <button
        type="button"
        aria-label="Oldingi hafta"
        disabled={offset <= -2}
        onClick={() => setOffset((o) => Math.max(o - 1, -2))}
        className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground disabled:opacity-30"
      >
        <ChevronLeft className="size-5" />
      </button>
      <div className="grid flex-1 grid-cols-7">
        {days.map((d, i) => {
          const future = d > today
          const old = d < oldest
          const sel = d === selected
          const st = status.get(d)
          return (
            <button
              key={d}
              type="button"
              data-silent
              disabled={future || old}
              onClick={() => onSelect(d)}
              className={cn("flex flex-col items-center gap-1.5 py-1", (future || old) && "opacity-40")}
            >
              <span className="text-[13px] text-muted-foreground">{DAY_SHORT[i]}</span>
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-full text-[17px] font-semibold transition-all",
                  sel
                    ? "scale-105 bg-primary text-primary-foreground"
                    : st === "all"
                      ? "bg-success/25 ring-2 ring-success"
                      : st === "some"
                        ? "bg-muted ring-2 ring-primary/50"
                        : "bg-muted/70",
                  d === today && !sel && "ring-2 ring-tint"
                )}
              >
                {Number(d.slice(8))}
              </span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        aria-label="Keyingi hafta"
        disabled={offset >= 0}
        onClick={() => setOffset((o) => Math.min(o + 1, 0))}
        className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground disabled:opacity-30"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}