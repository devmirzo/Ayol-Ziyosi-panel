import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ChevronRight, Crown, Search, Users } from "lucide-react"
import { MemberSheet } from "@/components/member-sheet"
import { Avatar, Section, StatusPill } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebounced } from "@/lib/admin-hooks"
import { dateUz } from "@/lib/format"
import { supabase } from "@/lib/supabase"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type Filter = "all" | "active" | "expired" | "pending" | "banned" | "staff"
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Hammasi" },
  { value: "active", label: "Faol" },
  { value: "expired", label: "Tugagan" },
  { value: "pending", label: "Tasdiqlanmagan" },
  { value: "banned", label: "Bloklangan" },
  { value: "staff", label: "Adminlar" },
]
const PAGE = 30

type Row = {
  id: string
  telegram_id: number
  username: string | null
  full_name: string
  role: "member" | "admin" | "owner"
  status: string
  subscription_until: string | null
}

export default function AdminMembers() {
  const [filter, setFilter] = useState<Filter>("all")
  const [search, setSearch] = useState("")
  const [limit, setLimit] = useState(PAGE)
  const [openId, setOpenId] = useState<string | null>(null)
  const term = useDebounced(search.trim(), 300)

  const list = useQuery({
    queryKey: ["admin-members", filter, term, limit],
    placeholderData: (prev) => prev,
    queryFn: async () => {
      let q = supabase
        .from("members")
        .select("id,telegram_id,username,full_name,role,status,subscription_until", { count: "exact" })
        .gt("telegram_id", 0) // o'zini o'chirganlar chiqmaydi
      if (filter === "staff") q = q.in("role", ["admin", "owner"])
      else if (filter !== "all") q = q.eq("role", "member").eq("status", filter)
      const s = term.replace(/[,()%*]/g, " ").trim()
      if (s) {
        q = q.or(
          `full_name.ilike.%${s}%,username.ilike.%${s}%${/^\d+$/.test(s) ? `,telegram_id.eq.${s}` : ""}`
        )
      }
      const { data, error, count } = await q.order("created_at", { ascending: false }).range(0, limit - 1)
      if (error) throw error
      return { rows: data as Row[], count: count ?? 0 }
    },
  })

  const rows = list.data?.rows ?? []
  const count = list.data?.count ?? 0

  return (
    <div className="space-y-4 pb-4">
      <div className="px-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setLimit(PAGE)
            }}
            placeholder="Ism, @username yoki ID"
            className="h-11 rounded-xl bg-muted pl-10 text-base"
          />
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => {
              haptic.select()
              setFilter(f.value)
              setLimit(PAGE)
            }}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              filter === f.value ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {list.isLoading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : rows.length === 0 ? (
        <div className="px-4">
          <div className="rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-7" />
            </span>
            <p className="mt-3 text-sm text-muted-foreground">Hech kim topilmadi.</p>
          </div>
        </div>
      ) : (
        <Section title={`${count} ta a'zo`}>
          {rows.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                haptic.tap()
                setOpenId(m.id)
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted/70"
            >
              <Avatar name={m.full_name} size={42} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[15px] font-medium">{m.full_name}</span>
                  {m.role !== "member" && <Crown className="size-3.5 shrink-0 text-warning" />}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {m.username ? `@${m.username} · ` : ""}
                  {m.role === "member" ? dateUz(m.subscription_until) : "Cheklanmagan"}
                </span>
              </span>
              <StatusPill status={m.status} />
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
            </button>
          ))}
        </Section>
      )}

      {rows.length < count && (
        <div className="px-4">
          <Button variant="secondary" className="h-11 w-full rounded-xl" onClick={() => setLimit((l) => l + PAGE)}>
            Yana yuklash
          </Button>
        </div>
      )}

      <MemberSheet memberId={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}