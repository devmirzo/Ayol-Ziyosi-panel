import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BadgeCheck, CalendarClock, CalendarOff, Crown, Flame, Lock, Moon, PartyPopper, Plus,
  Receipt, Sun, Sunrise, Sunset, Users, type LucideIcon,
} from "lucide-react"
import { HabitRow } from "@/components/habit-row"
import { HabitSheet } from "@/components/habit-sheet"
import { HabitForm } from "@/components/habit-form"
import { PageHeader, Row, Section } from "@/components/ios"
import { ProgressRing } from "@/components/progress-ring"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isEntitled, isStaff } from "@/lib/access"
import { type Me, useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"
import { daysLeft, isoDow, prettyDate, tashkentDate, tashkentHour } from "@/lib/dates"
import { dateUz } from "@/lib/format"
import { type Habit, useHabits, useLogs, useSetLog, useStreakMap } from "@/lib/habits-data"

function greeting(): { text: string; icon: LucideIcon } {
  const h = tashkentHour()
  if (h < 5) return { text: "Xayrli tun", icon: Moon }
  if (h < 12) return { text: "Xayrli tong", icon: Sunrise }
  if (h < 18) return { text: "Xayrli kun", icon: Sun }
  return { text: "Xayrli kech", icon: Sunset }
}

function MembershipCard({ me }: { me: Me }) {
  const left = daysLeft(me.subscription_until)

  if (isStaff(me)) {
    return (
      <Banner icon={Crown} tone="bg-warning text-warning-foreground" title="Administrator" text="Muddat cheklanmagan" />
    )
  }
  if (!isEntitled(me)) {
    return (
      <Banner
        icon={Lock}
        tone="bg-muted text-muted-foreground"
        title="A'zolik faol emas"
        text={me.status === "expired" ? "Muddatingiz tugagan. Davom etish uchun chek yuboring." : "Boshlash uchun botda to'lov chekini yuboring."}
        action={<Button size="sm" className="rounded-full" onClick={openBot}>Botga o'tish</Button>}
      />
    )
  }
  const soon = left !== null && left <= 3
  return (
    <Banner
      icon={soon ? CalendarClock : BadgeCheck}
      tone={soon ? "bg-warning text-warning-foreground" : "bg-success text-success-foreground"}
      title={soon ? `${left} kun qoldi` : "A'zolik faol"}
      text={`${dateUz(me.subscription_until)} gacha`}
      action={soon ? <Button size="sm" className="rounded-full" onClick={openBot}>Uzaytirish</Button> : undefined}
    />
  )
}

function Banner({ icon: Icon, tone, title, text, action }: {
  icon: LucideIcon
  tone: string
  title: string
  text: string
  action?: React.ReactNode
}) {
  return (
    <div className="px-4">
      <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
        <span className={`grid size-11 shrink-0 place-items-center rounded-full ${tone}`}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p className="truncate text-sm text-muted-foreground">{text}</p>
        </div>
        {action}
      </div>
    </div>
  )
}

export default function HomePage() {
  const me = useMe()
  const navigate = useNavigate()
  const entitled = isEntitled(me)
  const { data: habits, isLoading } = useHabits()
  const { data: logs } = useLogs(28)
  const streaks = useStreakMap()
  const setLog = useSetLog()
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const today = tashkentDate()
  const dow = isoDow(today)
  const todays = (habits ?? []).filter((h) => h.is_active && h.days_of_week.includes(dow))
  const todayLogs = new Map<string, boolean>(
    (logs ?? []).filter((l) => l.log_date === today).map((l) => [l.habit_id, l.done])
  )
  const done = todays.filter((h) => todayLogs.get(h.id) === true).length
  const total = todays.length
  const best = Math.max(0, ...[...streaks.values()].map((s) => s.current_streak))
  const g = greeting()

  return (
    <div className="space-y-5 pb-4">
      <PageHeader
        title={`Salom, ${me.full_name.split(" ")[0]}`}
        subtitle={`${g.text} · ${prettyDate(today)}`}
        action={
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
            <g.icon className="size-5" />
          </span>
        }
      />

      <MembershipCard me={me} />

      {entitled && (
        <>
          {isLoading ? (
            <div className="space-y-3 px-4">
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-40 rounded-2xl" />
            </div>
          ) : (habits ?? []).length === 0 ? (
            <div className="px-4">
              <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-secondary-foreground">
                  <Plus className="size-7" />
                </span>
                <p className="mt-3 font-semibold">Birinchi odatingizni qo'shing</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Namoz, suv ichish, piyoda yurish, kitob o'qish. Bot vaqtida eslatadi.
                </p>
                <Button className="mt-4 rounded-full" onClick={() => navigate("/habits", { state: { add: true } })}>
                  <Plus className="size-4" /> Odat qo'shish
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="px-4">
                <div className="flex items-center gap-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/60">
                  <ProgressRing value={total ? done / total : 0}>
                    <div className="text-center leading-none">
                      <span className="text-2xl font-bold">{done}</span>
                      <span className="text-sm text-muted-foreground">/{total}</span>
                    </div>
                  </ProgressRing>
                  <div className="min-w-0 space-y-1.5">
                    <p className="font-semibold">Bugungi odatlar</p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      {total === 0 ? (
                        <>
                          <CalendarOff className="size-4" /> Bugun rejada odat yo'q
                        </>
                      ) : done === total ? (
                        <>
                          <PartyPopper className="size-4 text-primary" /> Barakalla! Hammasi bajarildi
                        </>
                      ) : (
                        `${total - done} ta odat qoldi`
                      )}
                    </p>
                    {best > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                        <Flame className="size-3.5 text-warning" /> {best} kunlik streak
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {total > 0 && (
                <Section title="Bugun">
                  {todays.map((h) => {
                    const v = todayLogs.get(h.id)
                    return (
                      <HabitRow
                        key={h.id}
                        habit={h}
                        streak={streaks.get(h.id)?.current_streak ?? 0}
                        state={v === true ? "done" : v === false ? "missed" : "none"}
                        onToggle={() =>
                          setLog.mutate({ habitId: h.id, date: today, done: v === true ? null : true })
                        }
                        onOpen={() => setOpenId(h.id)}
                      />
                    )
                  })}
                </Section>
              )}
            </>
          )}
        </>
      )}

      <Section title="Tezkor">
        <Row icon={Users} iconClass="bg-brand text-brand-foreground" title="Klub a'zolari" onClick={() => navigate("/club")} />
        <Row icon={Receipt} iconClass="bg-secondary text-secondary-foreground" title="To'lovlar tarixi" onClick={() => navigate("/profile/payments")} />
      </Section>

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