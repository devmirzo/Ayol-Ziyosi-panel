import { useEffect, useState, type ReactNode } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Bell, CalendarDays, FileText, Hourglass, Info, Link2, ListChecks,
  Loader2, Lock, Moon, Sparkles, Sunrise, Wallet, type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Row, Section } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { adminErrorText, callAdmin } from "@/lib/admin-api"
import { useMe } from "@/lib/auth"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

type Form = {
  monthly_price: string
  period_days: string
  grace_days: string
  max_active_habits: string
  reminder_days: number[]
  daily_summary_time: string
  weekly_report_time: string
  about_project: string
  founder_text: string
}

const REMIND_OPTIONS = [7, 5, 3, 2, 1, 0]

function fromServer(s: Record<string, unknown>): Form {
  return {
    monthly_price: String(s.monthly_price ?? 200000),
    period_days: String(s.period_days ?? 30),
    grace_days: String(s.grace_days ?? 3),
    max_active_habits: String(s.max_active_habits ?? 20),
    reminder_days: (s.reminder_days as number[] | undefined) ?? [3, 1, 0],
    daily_summary_time: String(s.daily_summary_time ?? "21:00"),
    weekly_report_time: String(s.weekly_report_time ?? "20:00"),
    about_project: String(s.about_project ?? ""),
    founder_text: String(s.founder_text ?? ""),
  }
}

function Field({ icon: Icon, label, hint, children }: {
  icon: LucideIcon
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2 px-4 py-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4 text-muted-foreground" /> {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export default function AdminSettings() {
  const me = useMe()
  const qc = useQueryClient()
  const owner = me.role === "owner"
  const [form, setForm] = useState<Form | null>(null)
  const [saving, setSaving] = useState(false)

  const settings = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("key,value")
      if (error) throw error
      return Object.fromEntries((data as { key: string; value: unknown }[]).map((r) => [r.key, r.value]))
    },
  })

  useEffect(() => {
    if (settings.data && !form) setForm(fromServer(settings.data))
  }, [settings.data, form])

  if (!settings.data || !form) {
    return (
      <div className="space-y-3 px-4">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    )
  }

  const original = fromServer(settings.data)
  const changed = (Object.keys(form) as (keyof Form)[]).filter(
    (k) => JSON.stringify(form[k]) !== JSON.stringify(original[k])
  )
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v })
  const num = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    set(k, e.target.value.replace(/\D/g, "").slice(0, 9) as never)
  const groupId = settings.data.club_group_id

  async function save() {
    if (!form) return
    setSaving(true)
    const failed: string[] = []
    for (const k of changed) {
      const raw = form[k]
      const value =
        k === "monthly_price" || k === "period_days" || k === "grace_days" || k === "max_active_habits"
          ? Number(raw)
          : raw
      try {
        await callAdmin("update_setting", { key: k, value })
      } catch (e) {
        failed.push(`${k}: ${adminErrorText(e)}`)
      }
    }
    await qc.invalidateQueries({ queryKey: ["admin-settings"] })
    await qc.invalidateQueries({ queryKey: ["admin-audit"] })
    setForm(null) // serverdan qayta o'qiladi
    setSaving(false)
    if (failed.length) toast.error(failed.join("\n"))
    else toast.success("Sozlamalar saqlandi")
  }

  const dis = !owner

  return (
    <div className="space-y-5 pb-4">
      {!owner && (
        <div className="px-4">
          <div className="flex items-center gap-3 rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
            <Lock className="size-4 shrink-0" /> Sozlamalarni faqat klub egasi o'zgartira oladi.
          </div>
        </div>
      )}

      <Section title="A'zolik">
        <Field icon={Wallet} label="Oylik narx (so'm)">
          <Input value={form.monthly_price} onChange={num("monthly_price")} inputMode="numeric" disabled={dis} className="h-11 rounded-xl text-base" />
        </Field>
        <Field icon={CalendarDays} label="A'zolik davri (kun)">
          <Input value={form.period_days} onChange={num("period_days")} inputMode="numeric" disabled={dis} className="h-11 rounded-xl text-base" />
        </Field>
        <Field icon={Hourglass} label="Imtiyozli davr (kun)" hint="Muddat tugagach, guruhdan chiqarilguncha o'tadigan kunlar.">
          <Input value={form.grace_days} onChange={num("grace_days")} inputMode="numeric" disabled={dis} className="h-11 rounded-xl text-base" />
        </Field>
      </Section>

      <Section title="Eslatmalar">
        <Field icon={Bell} label="Muddat tugashidan oldin eslatish" hint="Tanlangan kunlarda a'zoga eslatma boradi (0 = tugagan kuni).">
          <div className="flex flex-wrap gap-2">
            {REMIND_OPTIONS.map((n) => {
              const on = form.reminder_days.includes(n)
              return (
                <button
                  key={n}
                  type="button"
                  disabled={dis}
                  onClick={() =>
                    set(
                      "reminder_days",
                      (on ? form.reminder_days.filter((x) => x !== n) : [...form.reminder_days, n]).sort((a, b) => b - a)
                    )
                  }
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors disabled:opacity-60",
                    on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  {n === 0 ? "Tugagan kuni" : `${n} kun`}
                </button>
              )
            })}
          </div>
        </Field>
        <Field icon={Moon} label="Kunlik xulosa vaqti">
          <Input type="time" value={form.daily_summary_time} onChange={(e) => set("daily_summary_time", e.target.value)} disabled={dis} className="h-11 rounded-xl text-base" />
        </Field>
        <Field icon={Sunrise} label="Haftalik hisobot vaqti (yakshanba)">
          <Input type="time" value={form.weekly_report_time} onChange={(e) => set("weekly_report_time", e.target.value)} disabled={dis} className="h-11 rounded-xl text-base" />
        </Field>
      </Section>

      <Section title="Odatlar">
        <Field icon={ListChecks} label="Bir a'zodagi odatlar chegarasi">
          <Input value={form.max_active_habits} onChange={num("max_active_habits")} inputMode="numeric" disabled={dis} className="h-11 rounded-xl text-base" />
        </Field>
      </Section>

      <Section title="Bot matnlari" footer="Botdagi «Loyiha haqida» va «Loyiha asoschisi» tugmalari shu matnlarni ko'rsatadi.">
        <Field icon={Sparkles} label="Loyiha haqida">
          <Textarea value={form.about_project} onChange={(e) => set("about_project", e.target.value)} rows={6} disabled={dis} className="rounded-xl text-base" />
        </Field>
        <Field icon={FileText} label="Loyiha asoschisi">
          <Textarea value={form.founder_text} onChange={(e) => set("founder_text", e.target.value)} rows={5} disabled={dis} className="rounded-xl text-base" />
        </Field>
      </Section>

      <Section
        title="Ulanish"
        footer="Karta raqami, karta egasi va guruh havolasi xavfsizlik uchun Supabase → Edge Functions → Secrets bo'limida saqlanadi."
      >
        <Row
          icon={Link2}
          iconClass={groupId ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}
          title="Klub guruhi"
          subtitle={groupId ? "Ulangan" : "Ulanmagan: guruhda /setgroup yozing"}
        />
        <Row icon={Info} iconClass="bg-muted text-muted-foreground" title="Bot sozlamalari" subtitle="Secrets orqali boshqariladi" />
      </Section>

      {owner && (
        <div className="px-4">
          <Button className="h-12 w-full rounded-xl" disabled={changed.length === 0 || saving} onClick={save}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {changed.length ? `Saqlash (${changed.length})` : "Saqlash"}
          </Button>
        </div>
      )}
    </div>
  )
}