import { useRef, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import {
  AtSign, Ban, Briefcase, Cake, CalendarClock, CalendarPlus, Crown, Gift, Hash, LogOut,
  Quote, Receipt, ShieldCheck, Target, UserCog,
} from "lucide-react"
import { toast } from "sonner"
import { Row, Section, StatusPill } from "@/components/ios"
import { TgAvatar } from "@/components/tg-avatar"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { adminErrorText, callAdmin } from "@/lib/admin-api"
import { useInvalidateAdmin } from "@/lib/admin-hooks"
import { useMe } from "@/lib/auth"
import { dateUz, money } from "@/lib/format"
import { supabase } from "@/lib/supabase"
import { haptic } from "@/lib/telegram"
import { cn } from "@/lib/utils"

type Detail = {
  id: string
  telegram_id: number
  username: string | null
  full_name: string
  role: "member" | "admin" | "owner"
  status: "pending" | "active" | "expired" | "banned"
  subscription_until: string | null
  created_at: string
  group_removed_at: string | null
  intros: {
    age: number | null
    occupation: string | null
    goal: string | null
    about: string | null
    is_public: boolean
    photo_file_id: string | null
  } | null
}
type Pay = { id: string; amount: number; period_start: string; period_end: string; created_at: string }

const PRESETS = [30, 90, 180, 365]

function Info({ icon: Icon, text }: { icon: typeof Cake; text: string }) {
  return (
    <p className="flex gap-2 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  )
}

export function MemberSheet({ memberId, onClose }: { memberId: string | null; onClose: () => void }) {
  const me = useMe()
  const invalidate = useInvalidateAdmin()
  const [days, setDays] = useState("30")
  const [confirm, setConfirm] = useState<{ title: string; text: string; run: () => void } | null>(null)

  const detail = useQuery({
    queryKey: ["admin-member", memberId],
    enabled: !!memberId,
    queryFn: async (): Promise<Detail> => {
      const { data, error } = await supabase
        .from("members")
        .select(
          "id,telegram_id,username,full_name,role,status,subscription_until,created_at,group_removed_at," +
            "intros(age,occupation,goal,about,is_public,photo_file_id)"
        )
        .eq("id", memberId!)
        .single()
      if (error) throw error
      return data as unknown as Detail
    },
  })

  const pays = useQuery({
    queryKey: ["admin-member-pay", memberId],
    enabled: !!memberId,
    queryFn: async (): Promise<Pay[]> => {
      const { data, error } = await supabase
        .from("payments")
        .select("id,amount,period_start,period_end,created_at")
        .eq("member_id", memberId!)
        .order("created_at", { ascending: false })
        .limit(5)
      if (error) throw error
      return data as Pay[]
    },
  })

  const act = useMutation({
    mutationFn: (v: { action: string; payload: Record<string, unknown>; ok: string }) =>
      callAdmin(v.action, v.payload),
    onSuccess: (_d, v) => {
      haptic.success()
      toast.success(v.ok)
      invalidate()
    },
    onError: (e) => {
      haptic.error()
      toast.error(adminErrorText(e))
    },
  })

  // Yopilish animatsiyasida mazmun yo'qolib qolmasligi uchun oxirgisini eslab qolamiz
  const last = useRef<Detail | null>(null)
  if (detail.data) last.current = detail.data
  const m = memberId ? (detail.data ?? null) : last.current

  const daysNum = Number(days)
  const daysOk = Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= 3650
  const isMember = m?.role === "member"
  const canChangeRole = me.role === "owner" && m && m.role !== "owner"

  return (
    <>
      <Drawer open={!!memberId} onOpenChange={(o) => !o && onClose()}>
        <DrawerContent className="max-h-[92svh]">
          <div className="space-y-5 overflow-y-auto px-4 pb-6 pt-2 safe-bottom">
            {!m ? (
              <div className="space-y-3">
                <DrawerTitle className="sr-only">A'zo</DrawerTitle>
                <DrawerDescription className="sr-only">Yuklanmoqda</DrawerDescription>
                <Skeleton className="h-20 rounded-2xl" />
                <Skeleton className="h-40 rounded-2xl" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 px-1">
                  <TgAvatar name={m.full_name} fileId={m.intros?.photo_file_id} size={60} />
                  <div className="min-w-0">
                    <DrawerTitle className="flex items-center gap-1.5 truncate text-xl font-semibold">
                      {m.full_name}
                      {m.role !== "member" && <Crown className="size-4 shrink-0 text-warning" />}
                    </DrawerTitle>
                    <DrawerDescription className="flex items-center gap-2">
                      <StatusPill status={m.status} />
                      {m.role === "owner" ? "Ega" : m.role === "admin" ? "Administrator" : "A'zo"}
                    </DrawerDescription>
                  </div>
                </div>

                <Section className="px-0">
                  <Row icon={Hash} iconClass="bg-muted text-muted-foreground" title="Telegram ID" trailing={m.telegram_id} />
                  {m.username && (
                    <Row icon={AtSign} iconClass="bg-muted text-muted-foreground" title="Username" trailing={`@${m.username}`} />
                  )}
                  <Row
                    icon={CalendarClock}
                    iconClass="bg-brand text-brand-foreground"
                    title="Muddat tugashi"
                    trailing={m.role === "member" ? dateUz(m.subscription_until) : "Cheklanmagan"}
                  />
                  <Row icon={CalendarPlus} iconClass="bg-muted text-muted-foreground" title="Ro'yxatdan o'tgan" trailing={dateUz(m.created_at)} />
                  {m.group_removed_at && (
                    <Row icon={LogOut} iconClass="bg-warning text-warning-foreground" title="Guruhdan chiqarilgan" trailing={dateUz(m.group_removed_at)} />
                  )}
                </Section>

                {m.intros && (m.intros.age || m.intros.occupation || m.intros.goal || m.intros.about) && (
                  <div className="space-y-2 rounded-2xl bg-muted/50 p-4">
                    {m.intros.age && <Info icon={Cake} text={`${m.intros.age} yosh`} />}
                    {m.intros.occupation && <Info icon={Briefcase} text={m.intros.occupation} />}
                    {m.intros.goal && <Info icon={Target} text={m.intros.goal} />}
                    {m.intros.about && <Info icon={Quote} text={m.intros.about} />}
                  </div>
                )}

                {(pays.data ?? []).length > 0 && (
                  <Section title="So'nggi to'lovlar" className="px-0">
                    {(pays.data ?? []).map((p) => (
                      <Row
                        key={p.id}
                        icon={p.amount === 0 ? Gift : Receipt}
                        iconClass={p.amount === 0 ? "bg-secondary text-secondary-foreground" : "bg-success text-success-foreground"}
                        title={p.amount === 0 ? "Admin tomonidan" : `${money(p.amount)} so'm`}
                        subtitle={`${dateUz(p.created_at)} · ${dateUz(p.period_start)} – ${dateUz(p.period_end)}`}
                      />
                    ))}
                  </Section>
                )}

                {isMember && (
                  <div className="space-y-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <Gift className="size-4 text-muted-foreground" /> Obuna berish (kun)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PRESETS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setDays(String(p))}
                          className={cn(
                            "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                            days === String(p) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={days}
                        onChange={(e) => setDays(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        inputMode="numeric"
                        className="h-11 rounded-xl text-base"
                      />
                      <Button
                        className="h-11 shrink-0 rounded-xl"
                        disabled={!daysOk || act.isPending}
                        onClick={() =>
                          setConfirm({
                            title: "Obuna berilsinmi?",
                            text: `${m.full_name} ga ${daysNum} kunlik a'zolik beriladi va unga Telegram'da xabar ketadi.`,
                            run: () =>
                              act.mutate({
                                action: "grant",
                                payload: { member_id: m.id, days: daysNum },
                                ok: `${daysNum} kun berildi`,
                              }),
                          })
                        }
                      >
                        <Gift className="size-4" /> Berish
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid gap-3">
                  {isMember && (
                    <Button
                      variant="secondary"
                      className={cn("h-12 rounded-xl", m.status !== "banned" && "text-destructive")}
                      disabled={act.isPending}
                      onClick={() =>
                        setConfirm(
                          m.status === "banned"
                            ? {
                                title: "Blokdan chiqarilsinmi?",
                                text: `${m.full_name} qayta faollashtiriladi.`,
                                run: () =>
                                  act.mutate({
                                    action: "set_status",
                                    payload: { member_id: m.id, banned: false },
                                    ok: "Blokdan chiqarildi",
                                  }),
                              }
                            : {
                                title: "A'zo bloklansinmi?",
                                text: `${m.full_name} botdan foydalana olmaydi va klub guruhidan chiqariladi.`,
                                run: () =>
                                  act.mutate({
                                    action: "set_status",
                                    payload: { member_id: m.id, banned: true },
                                    ok: "A'zo bloklandi",
                                  }),
                              }
                        )
                      }
                    >
                      {m.status === "banned" ? <ShieldCheck className="size-4" /> : <Ban className="size-4" />}
                      {m.status === "banned" ? "Blokdan chiqarish" : "Bloklash"}
                    </Button>
                  )}
                  {canChangeRole && (
                    <Button
                      variant="secondary"
                      className="h-12 rounded-xl"
                      disabled={act.isPending}
                      onClick={() => {
                        const toAdmin = m.role === "member"
                        setConfirm({
                          title: toAdmin ? "Administrator qilinsinmi?" : "Adminlikdan olinsinmi?",
                          text: toAdmin
                            ? `${m.full_name} arizalarni ko'ra oladi, obuna beradi va e'lon yuboradi.`
                            : `${m.full_name} oddiy a'zoga aylanadi.`,
                          run: () =>
                            act.mutate({
                              action: "set_role",
                              payload: { member_id: m.id, role: toAdmin ? "admin" : "member" },
                              ok: toAdmin ? "Administrator qilindi" : "Adminlikdan olindi",
                            }),
                        })
                      }}
                    >
                      <UserCog className="size-4" />
                      {m.role === "member" ? "Administrator qilish" : "Adminlikdan olish"}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Yo'q</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirm?.run()
                setConfirm(null)
              }}
            >
              Ha
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}