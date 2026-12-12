import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Ban, BadgeCheck, CircleX, Gift, History, Megaphone, Settings2, ShieldCheck, UserCog, UserX,
  type LucideIcon,
} from "lucide-react"
import { Row, Section } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ago } from "@/lib/ago"
import { dateUz } from "@/lib/format"
import { supabase } from "@/lib/supabase"

const PAGE = 30

type Log = {
  id: number
  action: string
  target_type: string | null
  target_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  created_at: string
  members: { full_name: string } | null
}

const ACTIONS: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  grant_subscription: { label: "Obuna berildi", icon: Gift, tone: "bg-success text-success-foreground" },
  ban: { label: "Bloklandi", icon: Ban, tone: "bg-destructive text-white" },
  unban: { label: "Blokdan chiqarildi", icon: ShieldCheck, tone: "bg-success text-success-foreground" },
  set_role: { label: "Rol o'zgartirildi", icon: UserCog, tone: "bg-warning text-warning-foreground" },
  registration_approved: { label: "Ariza tasdiqlandi", icon: BadgeCheck, tone: "bg-success text-success-foreground" },
  registration_rejected: { label: "Ariza rad etildi", icon: CircleX, tone: "bg-destructive text-white" },
  setting_update: { label: "Sozlama o'zgardi", icon: Settings2, tone: "bg-brand text-brand-foreground" },
  broadcast_create: { label: "E'lon yaratildi", icon: Megaphone, tone: "bg-primary text-primary-foreground" },
  member_deleted_self: { label: "A'zo ma'lumotlarini o'chirdi", icon: UserX, tone: "bg-muted text-muted-foreground" },
}

function detail(l: Log): string {
  const n = l.new_value ?? {}
  const o = l.old_value ?? {}
  switch (l.action) {
    case "grant_subscription":
      return `+${n.days} kun, yangi muddat ${dateUz(n.until as string)}`
    case "set_role":
      return `${o.role} → ${n.role}`
    case "setting_update":
      return String(l.target_id ?? "")
    case "broadcast_create":
      return `${n.recipients} ta a'zoga`
    case "ban":
    case "unban":
      return `${o.status} → ${n.status}`
    default:
      return ""
  }
}

export default function AdminAudit() {
  const [limit, setLimit] = useState(PAGE)

  const list = useQuery({
    queryKey: ["admin-audit", limit],
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("audit_log")
        .select("id,action,target_type,target_id,old_value,new_value,created_at,members(full_name)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(0, limit - 1)
      if (error) throw error
      const rows = data as unknown as Log[]

      // A'zoga qaratilgan amallar uchun a'zo ismini topamiz
      const ids = [...new Set(rows.filter((r) => r.target_type === "member" && r.target_id).map((r) => r.target_id!))]
      const names = new Map<string, string>()
      if (ids.length) {
        const { data: ms } = await supabase.from("members").select("id,full_name").in("id", ids)
        for (const m of (ms ?? []) as { id: string; full_name: string }[]) names.set(m.id, m.full_name)
      }
      return { rows, names, count: count ?? 0 }
    },
  })

  const rows = list.data?.rows ?? []
  const names = list.data?.names ?? new Map<string, string>()
  const count = list.data?.count ?? 0

  if (list.isLoading) {
    return (
      <div className="space-y-3 px-4">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="px-4">
        <div className="rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-border/60">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
            <History className="size-7" />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">Hali amallar yo'q.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-4">
      <Section title="Admin amallari jurnali">
        {rows.map((l) => {
          const a = ACTIONS[l.action] ?? { label: l.action, icon: History, tone: "bg-muted text-muted-foreground" }
          const target = l.target_type === "member" && l.target_id ? names.get(l.target_id) : null
          const extra = detail(l)
          return (
            <Row
              key={l.id}
              icon={a.icon}
              iconClass={a.tone}
              title={target ? `${a.label}: ${target}` : a.label}
              subtitle={`${l.members?.full_name ?? "Tizim"} · ${ago(l.created_at)}${extra ? ` · ${extra}` : ""}`}
            />
          )
        })}
      </Section>
      {rows.length < count && (
        <div className="px-4">
          <Button variant="secondary" className="h-11 w-full rounded-xl" onClick={() => setLimit((v) => v + PAGE)}>
            Yana yuklash
          </Button>
        </div>
      )}
    </div>
  )
}