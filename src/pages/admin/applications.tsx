import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  BadgeCheck, Briefcase, Cake, Check, CircleX, FileText, Inbox, Quote, Target, X, ZoomIn,
} from "lucide-react"
import { toast } from "sonner"
import { Avatar, Segmented } from "@/components/ios"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Skeleton } from "@/components/ui/skeleton"
import { adminErrorText, callAdmin } from "@/lib/admin-api"
import { ago } from "@/lib/ago"
import { money } from "@/lib/format"
import { supabase } from "@/lib/supabase"
import { useTgBlob } from "@/lib/tg-file"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type AppRow = {
  id: string
  kind: "join" | "renew"
  status: "submitted" | "approved" | "rejected"
  receipt_file_id: string
  amount: number
  created_at: string
  reviewed_at: string | null
  members: {
    id: string
    full_name: string
    username: string | null
    telegram_id: number
    intros: { age: number | null; occupation: string | null; goal: string | null; about: string | null } | null
  } | null
}

type Tab = "pending" | "history"

function Receipt({ fileId }: { fileId: string }) {
  const { data, isLoading, isError } = useTgBlob(fileId)
  const [zoom, setZoom] = useState(false)

  if (isLoading) return <Skeleton className="h-44 w-full rounded-xl" />
  if (isError || !data) {
    return (
      <div className="rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">
        Chekni yuklab bo'lmadi. Uni botdagi xabardan ko'rishingiz mumkin.
      </div>
    )
  }
  if (data.type.startsWith("image/")) {
    return (
      <>
        <button type="button" onClick={() => setZoom(true)} className="relative block w-full overflow-hidden rounded-xl bg-muted">
          <img src={data.url} alt="Chek" className="max-h-60 w-full object-contain" />
          <span className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full bg-background/80 backdrop-blur">
            <ZoomIn className="size-4" />
          </span>
        </button>
        <Drawer open={zoom} onOpenChange={setZoom}>
          <DrawerContent className="max-h-[95svh]">
            <DrawerTitle className="sr-only">Chek</DrawerTitle>
            <DrawerDescription className="sr-only">Chek rasmi</DrawerDescription>
            <img src={data.url} alt="Chek" className="max-h-[85svh] w-full object-contain p-2" />
          </DrawerContent>
        </Drawer>
      </>
    )
  }
  return (
    <div className="space-y-1.5">
      <iframe src={data.url} title="Chek (PDF)" className="h-64 w-full rounded-xl bg-muted" />
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <FileText className="size-3.5" /> PDF chek. Ko'rinmasa, botdagi xabardan oching.
      </p>
    </div>
  )
}

function Info({ icon: Icon, text }: { icon: typeof Cake; text: string }) {
  return (
    <p className="flex gap-2 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  )
}

export default function AdminApplications() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>("pending")
  const [confirm, setConfirm] = useState<{ a: AppRow; decision: "approve" | "reject" } | null>(null)

  const list = useQuery({
    queryKey: ["admin-apps", tab],
    queryFn: async (): Promise<AppRow[]> => {
      let q = supabase
        .from("registrations")
        .select(
          "id,kind,status,receipt_file_id,amount,created_at,reviewed_at," +
            "members!registrations_member_id_fkey(id,full_name,username,telegram_id,intros(age,occupation,goal,about))"
        )
      q = tab === "pending"
        ? q.eq("status", "submitted").order("created_at")
        : q.in("status", ["approved", "rejected"]).order("reviewed_at", { ascending: false }).limit(30)
      const { data, error } = await q
      if (error) throw error
      return data as unknown as AppRow[]
    },
  })

  const review = useMutation({
    mutationFn: (v: { id: string; decision: "approve" | "reject" }) =>
      callAdmin("review_registration", v),
    onSuccess: (_d, v) => {
      haptic.success()
      toast.success(v.decision === "approve" ? "Ariza tasdiqlandi" : "Ariza rad etildi")
      setConfirm(null)
    },
    onError: (e) => {
      haptic.error()
      toast.error(adminErrorText(e))
      setConfirm(null)
    },
    onSettled: () => {
      for (const k of ["admin-apps", "admin-dash", "admin-pending", "admin-expiring"]) {
        void qc.invalidateQueries({ queryKey: [k] })
      }
    },
  })

  const rows = list.data ?? []

  return (
    <div className="space-y-4 px-4 pb-4">
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "pending", label: "Kutilmoqda" },
          { value: "history", label: "Tarix" },
        ]}
      />

      {list.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-border/60">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
            <Inbox className="size-7" />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">
            {tab === "pending" ? "Kutilayotgan ariza yo'q. Hammasi ko'rib chiqilgan." : "Hali tarix yo'q."}
          </p>
        </div>
      ) : (
        rows.map((a) => {
          const m = a.members
          const intro = m?.intros
          return (
            <div key={a.id} className="space-y-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
              <div className="flex items-center gap-3">
                <Avatar name={m?.full_name ?? "?"} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m?.full_name ?? "Noma'lum"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m?.username ? `@${m.username} · ` : ""}ID {m?.telegram_id}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                    a.kind === "join" ? "bg-brand text-brand-foreground" : "bg-secondary text-secondary-foreground"
                  )}
                >
                  {a.kind === "join" ? "Yangi" : "Uzaytirish"}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{money(a.amount)} so'm</span>
                <span className="text-muted-foreground">{ago(a.created_at)}</span>
              </div>

              {a.kind === "join" && intro && (
                <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
                  {intro.age && <Info icon={Cake} text={`${intro.age} yosh`} />}
                  {intro.occupation && <Info icon={Briefcase} text={intro.occupation} />}
                  {intro.goal && <Info icon={Target} text={intro.goal} />}
                  {intro.about && <Info icon={Quote} text={intro.about} />}
                </div>
              )}

              <Receipt fileId={a.receipt_file_id} />

              {a.status === "submitted" ? (
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="secondary" className="h-12 rounded-xl text-destructive" onClick={() => setConfirm({ a, decision: "reject" })}>
                    <X className="size-4" /> Rad etish
                  </Button>
                  <Button className="h-12 rounded-xl" onClick={() => setConfirm({ a, decision: "approve" })}>
                    <Check className="size-4" /> Tasdiqlash
                  </Button>
                </div>
              ) : (
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-sm font-medium",
                    a.status === "approved" ? "text-success" : "text-destructive"
                  )}
                >
                  {a.status === "approved" ? <BadgeCheck className="size-4" /> : <CircleX className="size-4" />}
                  {a.status === "approved" ? "Tasdiqlangan" : "Rad etilgan"}
                  {a.reviewed_at && <span className="font-normal text-muted-foreground">· {ago(a.reviewed_at)}</span>}
                </p>
              )}
            </div>
          )
        })
      )}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && !review.isPending && setConfirm(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.decision === "approve" ? "Ariza tasdiqlansinmi?" : "Ariza rad etilsinmi?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.decision === "approve"
                ? `${confirm.a.members?.full_name} uchun ${money(confirm.a.amount)} so'm to'lov qayd etiladi, a'zolik faollashadi va a'zoga Telegram'da xabar boradi.`
                : `${confirm?.a.members?.full_name} ga chek tasdiqlanmagani va uni qayta yuborish mumkinligi haqida xabar boradi.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={review.isPending}>Yo'q</AlertDialogCancel>
            <AlertDialogAction
              disabled={review.isPending}
              onClick={(e) => {
                e.preventDefault()
                if (confirm) review.mutate({ id: confirm.a.id, decision: confirm.decision })
              }}
            >
              {review.isPending ? "Kuting..." : "Ha"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}