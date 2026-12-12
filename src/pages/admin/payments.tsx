import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { CircleDollarSign, Copy, Gift, Receipt, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Row, Section, Segmented } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { dateUz, money } from "@/lib/format"
import { supabase } from "@/lib/supabase"

type Filter = "all" | "paid" | "free"
const PAGE = 30

type Pay = {
  id: string
  amount: number
  provider: string
  period_start: string
  period_end: string
  created_at: string
  members: { full_name: string; username: string | null } | null
}

export default function AdminPayments() {
  const [filter, setFilter] = useState<Filter>("all")
  const [limit, setLimit] = useState(PAGE)

  const dash = useQuery({
    queryKey: ["admin-dash"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_dashboard")
      if (error) throw error
      return data as { revenue_month: number }
    },
  })

  const list = useQuery({
    queryKey: ["admin-payments", filter, limit],
    placeholderData: (prev) => prev,
    queryFn: async () => {
      let q = supabase
        .from("payments")
        .select("id,amount,provider,period_start,period_end,created_at,members(full_name,username)", { count: "exact" })
      if (filter === "paid") q = q.gt("amount", 0)
      if (filter === "free") q = q.eq("amount", 0)
      const { data, error, count } = await q.order("created_at", { ascending: false }).range(0, limit - 1)
      if (error) throw error
      return { rows: data as unknown as Pay[], count: count ?? 0 }
    },
  })

  const rows = list.data?.rows ?? []
  const count = list.data?.count ?? 0

  async function copyCsv() {
    const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`
    const lines = [
      ["Sana", "A'zo", "Summa", "Usul", "Davr boshi", "Davr oxiri"].map(esc).join(","),
      ...rows.map((p) =>
        [
          dateUz(p.created_at),
          p.members?.full_name ?? "",
          p.amount,
          p.amount === 0 ? "admin" : p.provider,
          dateUz(p.period_start),
          dateUz(p.period_end),
        ].map(esc).join(",")
      ),
    ]
    try {
      await navigator.clipboard.writeText(lines.join("\n"))
      toast.success("CSV nusxalandi")
    } catch {
      toast.error("Nusxalab bo'lmadi")
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <div className="grid grid-cols-2 gap-3 px-4">
        <div className="rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
          <span className="grid size-9 place-items-center rounded-full bg-brand text-brand-foreground">
            <Wallet className="size-[18px]" />
          </span>
          <p className="mt-3 text-xl font-bold leading-none">{money(dash.data?.revenue_month ?? 0)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Shu oy tushumi (so'm)</p>
        </div>
        <div className="rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
          <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
            <CircleDollarSign className="size-[18px]" />
          </span>
          <p className="mt-3 text-xl font-bold leading-none">{count}</p>
          <p className="mt-1 text-xs text-muted-foreground">To'lovlar soni</p>
        </div>
      </div>

      <div className="flex items-center gap-2 px-4">
        <div className="flex-1">
          <Segmented<Filter>
            value={filter}
            onChange={(v) => {
              setFilter(v)
              setLimit(PAGE)
            }}
            options={[
              { value: "all", label: "Hammasi" },
              { value: "paid", label: "Chek orqali" },
              { value: "free", label: "Admin" },
            ]}
          />
        </div>
        <Button size="icon" variant="secondary" className="size-10 shrink-0 rounded-xl" onClick={copyCsv} aria-label="CSV nusxalash">
          <Copy className="size-4" />
        </Button>
      </div>

      {list.isLoading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : rows.length === 0 ? (
        <div className="px-4">
          <div className="rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-7" />
            </span>
            <p className="mt-3 text-sm text-muted-foreground">To'lovlar yo'q.</p>
          </div>
        </div>
      ) : (
        <Section>
          {rows.map((p) => (
            <Row
              key={p.id}
              icon={p.amount === 0 ? Gift : Receipt}
              iconClass={p.amount === 0 ? "bg-secondary text-secondary-foreground" : "bg-success text-success-foreground"}
              title={p.members?.full_name ?? "Noma'lum"}
              subtitle={`${dateUz(p.created_at)} · ${dateUz(p.period_start)} – ${dateUz(p.period_end)}`}
              trailing={p.amount === 0 ? "Admin" : `${money(p.amount)}`}
            />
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
    </div>
  )
}