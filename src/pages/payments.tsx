import { useQuery } from "@tanstack/react-query"
import { Clock, CircleX, CreditCard, Gift, Receipt, Send, type LucideIcon } from "lucide-react"
import { PageHeader, Row, Section, StatusPill } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isEntitled, isStaff } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"
import { daysLeft } from "@/lib/dates"
import { dateUz, money } from "@/lib/format"
import { supabase } from "@/lib/supabase"

type Payment = {
  id: string
  amount: number
  provider: string
  period_start: string
  period_end: string
  created_at: string
}
type Reg = { id: string; kind: "join" | "renew"; status: "submitted" | "approved" | "rejected"; created_at: string }

const providerIcon: Record<string, LucideIcon> = {
  telegram: CreditCard,
  click: CreditCard,
  payme: CreditCard,
  manual: Receipt,
}

export default function PaymentsPage() {
  const me = useMe()

  const payments = useQuery({
    queryKey: ["my-payments"],
    queryFn: async (): Promise<Payment[]> => {
      const { data, error } = await supabase
        .from("payments")
        .select("id,amount,provider,period_start,period_end,created_at")
        .eq("member_id", me.id)
        .order("created_at", { ascending: false })
        .limit(50)
      if (error) throw error
      return data as Payment[]
    },
  })

  const lastReg = useQuery({
    queryKey: ["my-last-registration"],
    queryFn: async (): Promise<Reg | null> => {
      const { data, error } = await supabase
        .from("registrations")
        .select("id,kind,status,created_at")
        .eq("member_id", me.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data as Reg | null
    },
  })

  const staff = isStaff(me)
  const left = daysLeft(me.subscription_until)
  const reg = lastReg.data
  const pendingReg = reg?.status === "submitted"

  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="To'lovlar" subtitle="A'zolik va to'lovlar tarixi" />

      <Section title="A'zolik">
        <Row title="Holat" trailing={<StatusPill status={me.status} />} />
        <Row title="Muddat tugashi" trailing={staff ? "Cheklanmagan" : dateUz(me.subscription_until)} />
        {!staff && isEntitled(me) && left !== null && <Row title="Qolgan vaqt" trailing={`${left} kun`} />}
      </Section>

      {reg && reg.status !== "approved" && (
        <Section title="Oxirgi ariza">
          {pendingReg ? (
            <Row
              icon={Clock}
              iconClass="bg-warning text-warning-foreground"
              title="Ko'rib chiqilmoqda"
              subtitle={`${reg.kind === "join" ? "Yangi a'zolik" : "Uzaytirish"} · ${dateUz(reg.created_at)}`}
            />
          ) : (
            <Row
              icon={CircleX}
              iconClass="bg-destructive text-white"
              title="Chek tasdiqlanmadi"
              subtitle="Aniq va to'liq chekni qayta yuboring"
            />
          )}
        </Section>
      )}

      {!staff && !pendingReg && (
        <div className="px-4">
          <Button className="h-12 w-full rounded-xl" onClick={openBot}>
            <Send className="size-4" />
            {isEntitled(me) ? "A'zolikni uzaytirish" : "Chek yuborish"}
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            To'lov cheki botda yuboriladi, admin tasdiqlagach muddat uzayadi.
          </p>
        </div>
      )}

      {payments.isLoading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : (payments.data ?? []).length === 0 ? (
        <div className="px-4">
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-7" />
            </span>
            <p className="mt-3 text-sm text-muted-foreground">Hali to'lovlar yo'q.</p>
          </div>
        </div>
      ) : (
        <Section title="To'lovlar">
          {(payments.data ?? []).map((p) => {
            const free = p.amount === 0
            const Icon = free ? Gift : (providerIcon[p.provider] ?? Receipt)
            return (
              <Row
                key={p.id}
                icon={Icon}
                iconClass={free ? "bg-secondary text-secondary-foreground" : "bg-success text-success-foreground"}
                title={free ? "Admin tomonidan berilgan" : `${money(p.amount)} so'm`}
                subtitle={`${dateUz(p.created_at)} · ${dateUz(p.period_start)} – ${dateUz(p.period_end)}`}
              />
            )
          })}
        </Section>
      )}
    </div>
  )
}