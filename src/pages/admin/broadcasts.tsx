import { useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { AlertTriangle, CheckCheck, Clock, Loader2, Megaphone, Send, Users } from "lucide-react"
import { toast } from "sonner"
import { Section } from "@/components/ios"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { adminErrorText, callAdmin } from "@/lib/admin-api"
import { useInvalidateAdmin } from "@/lib/admin-hooks"
import { ago } from "@/lib/ago"
import { supabase } from "@/lib/supabase"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type Bc = {
  id: string
  body: string
  status: "draft" | "queued" | "sending" | "done" | "failed"
  total_count: number
  sent_count: number
  failed_count: number
  created_at: string
}

const statusUi = {
  draft: { label: "Qoralama", icon: Clock, cls: "bg-muted text-muted-foreground" },
  queued: { label: "Navbatda", icon: Clock, cls: "bg-muted text-muted-foreground" },
  sending: { label: "Yuborilmoqda", icon: Loader2, cls: "bg-brand text-brand-foreground" },
  done: { label: "Yakunlandi", icon: CheckCheck, cls: "bg-success text-success-foreground" },
  failed: { label: "Xato", icon: AlertTriangle, cls: "bg-destructive text-white" },
} as const

export default function AdminBroadcasts() {
  const invalidate = useInvalidateAdmin()
  const [text, setText] = useState("")
  const [confirm, setConfirm] = useState(false)

  const recipients = useQuery({
    queryKey: ["admin-recipients"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("members")
        .select("id", { count: "exact", head: true })
        .gt("telegram_id", 0)
        .or(`role.in.(admin,owner),and(status.eq.active,subscription_until.gt.${new Date().toISOString()})`)
      if (error) throw error
      return count ?? 0
    },
  })

  const history = useQuery({
    queryKey: ["admin-broadcasts"],
    refetchInterval: (q) =>
      ((q.state.data as Bc[] | undefined) ?? []).some((b) => b.status === "queued" || b.status === "sending")
        ? 5000
        : false,
    queryFn: async (): Promise<Bc[]> => {
      const { data, error } = await supabase
        .from("broadcasts")
        .select("id,body,status,total_count,sent_count,failed_count,created_at")
        .order("created_at", { ascending: false })
        .limit(20)
      if (error) throw error
      return data as Bc[]
    },
  })

  const create = useMutation({
    mutationFn: () => callAdmin<{ recipients: number }>("broadcast_create", { body: text.trim() }),
    onSuccess: (d) => {
      haptic.success()
      toast.success(`E'lon navbatga qo'yildi (${d.recipients} a'zo)`)
      setText("")
      invalidate()
    },
    onError: (e) => {
      haptic.error()
      toast.error(adminErrorText(e))
    },
    onSettled: () => setConfirm(false),
  })

  const len = text.trim().length
  const valid = len >= 2 && len <= 3500

  return (
    <div className="space-y-5 pb-4">
      <Section
        title="Yangi e'lon"
        footer="Rasm bilan e'lon yuborish uchun botdagi /broadcast buyrug'idan foydalaning. Yuborish taxminan 1 daqiqada boshlanadi."
      >
        <div className="space-y-3 p-4">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            maxLength={3500}
            placeholder="E'lon matnini yozing..."
            className="rounded-xl text-base"
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Users className="size-3.5" /> {recipients.data ?? "—"} ta a'zoga
            </span>
            <span>{len}/3500</span>
          </div>
          {valid && (
            <div className="rounded-2xl rounded-bl-md bg-muted p-3 text-sm">
              <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Megaphone className="size-3.5" /> A'zo shunday ko'radi
              </p>
              <p className="whitespace-pre-line break-words">{text.trim()}</p>
            </div>
          )}
          <Button className="h-12 w-full rounded-xl" disabled={!valid || create.isPending} onClick={() => setConfirm(true)}>
            <Send className="size-4" /> Yuborish
          </Button>
        </div>
      </Section>

      <Section title="Oxirgi e'lonlar">
        {history.isLoading ? (
          <div className="p-4">
            <Skeleton className="h-16 rounded-xl" />
          </div>
        ) : (history.data ?? []).length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">Hali e'lon yuborilmagan.</p>
        ) : (
          (history.data ?? []).map((b) => {
            const ui = statusUi[b.status]
            const Icon = ui.icon
            const done = b.sent_count + b.failed_count
            const pct = b.total_count ? Math.min(100, Math.round((done * 100) / b.total_count)) : 0
            return (
              <div key={b.id} className="space-y-2 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", ui.cls)}>
                    <Icon className={cn("size-3.5", b.status === "sending" && "animate-spin")} />
                    {ui.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{ago(b.created_at)}</span>
                </div>
                <p className="line-clamp-3 whitespace-pre-line text-sm">{b.body}</p>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Yuborildi {b.sent_count} / {b.total_count}
                  {b.failed_count > 0 && ` · yetib bormadi ${b.failed_count}`}
                </p>
              </div>
            )
          })
        )}
      </Section>

      <AlertDialog open={confirm} onOpenChange={(o) => !o && !create.isPending && setConfirm(false)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>E'lon yuborilsinmi?</AlertDialogTitle>
            <AlertDialogDescription>
              Bu e'lon {recipients.data ?? "barcha"} ta faol a'zoga Telegram orqali yuboriladi. Yuborilgach qaytarib bo'lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={create.isPending}>Yo'q</AlertDialogCancel>
            <AlertDialogAction
              disabled={create.isPending}
              onClick={(e) => {
                e.preventDefault()
                create.mutate()
              }}
            >
              {create.isPending ? "Kuting..." : "Yuborish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}