import { useNavigate } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AtSign, BadgeCheck, CheckCheck, Crown, Eye, Flame, Hash, Palette, Pencil, Receipt,
  Target, Trophy, Users, Vibrate, Volume2, type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Avatar, PageHeader, Row, Section, StatusPill } from "@/components/ios"
import { ThemeSwitch } from "@/components/theme-switch"
import { Switch } from "@/components/ui/switch"
import { isEntitled, isStaff } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { dateUz } from "@/lib/format"
import { setFeedbackPrefs, useFeedbackPrefs } from "@/lib/feedback"
import { useHabits, useStreakMap } from "@/lib/habits-data"
import { supabase } from "@/lib/supabase"
import { haptic, tg } from "@/lib/telegram"
import { cn } from "@/lib/utils"

function Stat({ icon: Icon, value, label, tone }: {
  icon: LucideIcon
  value: number
  label: string
  tone: string
}) {
  return (
    <div>
      <span className={cn("mx-auto grid size-11 place-items-center rounded-2xl", tone)}>
        <Icon className="size-5" />
      </span>
      <p className="mt-1.5 text-[22px] font-bold leading-none">{value}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">{label}</p>
    </div>
  )
}

export default function ProfilePage() {
  const me = useMe()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const photo = tg()?.initDataUnsafe.user?.photo_url
  const prefs = useFeedbackPrefs()
  const { data: habits } = useHabits()
  const streaks = useStreakMap()

  const ids = (habits ?? []).map((h) => h.id)
  const total = useQuery({
    queryKey: ["my-total-done", ids.join(",")],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("habit_logs")
        .select("id", { count: "exact", head: true })
        .in("habit_id", ids)
        .eq("done", true)
      if (error) throw error
      return count ?? 0
    },
  })
  const bestCurrent = Math.max(0, ...[...streaks.values()].map((s) => s.current_streak))
  const bestLongest = Math.max(0, ...[...streaks.values()].map((s) => s.longest_streak))

  const intro = useQuery({
    queryKey: ["intro"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("intros")
        .select("age,occupation,goal,about,is_public")
        .eq("member_id", me.id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })

  const togglePublic = useMutation({
    mutationFn: async (v: boolean) => {
      const { data: ex } = await supabase.from("intros").select("member_id").eq("member_id", me.id).maybeSingle()
      const { error } = ex
        ? await supabase.from("intros").update({ is_public: v }).eq("member_id", me.id)
        : await supabase.from("intros").insert({ member_id: me.id, is_public: v })
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["intro"] })
      void qc.invalidateQueries({ queryKey: ["club"] })
    },
    onError: () => toast.error("Saqlab bo'lmadi"),
  })

  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="Profil" back />

      <div className="px-4">
        <div className="rounded-3xl bg-card p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar name={me.full_name} src={photo} size={72} />
              {isEntitled(me) && (
                <span className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-success text-success-foreground ring-2 ring-card">
                  <BadgeCheck className="size-3.5" />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[22px] font-bold leading-tight">{me.full_name}</p>
              {me.username && <p className="truncate text-[15px] text-muted-foreground">@{me.username}</p>}
              <div className="mt-1.5">
                <StatusPill status={me.status} />
              </div>
            </div>
          </div>
          <div className="my-4 h-px bg-border/60" />
          <div className="grid grid-cols-4 gap-1 text-center">
            <Stat icon={Target} value={(habits ?? []).length} label="Odat" tone="bg-brand text-brand-foreground" />
            <Stat icon={Flame} value={bestCurrent} label="Streak" tone="bg-warning text-warning-foreground" />
            <Stat icon={Trophy} value={bestLongest} label="Rekord" tone="bg-secondary text-secondary-foreground" />
            <Stat icon={CheckCheck} value={total.data ?? 0} label="Bajarish" tone="bg-primary text-primary-foreground" />
          </div>
        </div>
      </div>

      <Section title="Hisob">
        <Row icon={Hash} iconClass="bg-muted text-muted-foreground" title="Telegram ID" trailing={me.telegram_id} />
        {me.username && (
          <Row icon={AtSign} iconClass="bg-muted text-muted-foreground" title="Foydalanuvchi nomi" trailing={`@${me.username}`} />
        )}
        <Row
          icon={Eye}
          iconClass="bg-brand text-brand-foreground"
          title="Klub ro'yxatida ko'rinish"
          subtitle="O'chirsangiz, boshqa a'zolar profilingizni ko'rmaydi"
          trailing={
            <Switch
              checked={intro.data?.is_public ?? false}
              disabled={intro.isLoading || togglePublic.isPending}
              onCheckedChange={(v) => {
                haptic.select()
                togglePublic.mutate(v)
              }}
            />
          }
        />
      </Section>

      <Section title="A'zolik va klub">
        <Row
          icon={Receipt}
          iconClass="bg-brand text-brand-foreground"
          title="To'lovlar"
          subtitle={isStaff(me) ? "Muddat cheklanmagan" : `Muddat: ${dateUz(me.subscription_until)}`}
          onClick={() => navigate("/profile/payments")}
        />
        <Row
          icon={Pencil}
          iconClass="bg-primary text-primary-foreground"
          title="Tanishtiruvni tahrirlash"
          subtitle="Ism, yosh, kasb, maqsad"
          onClick={() => navigate("/profile/edit")}
        />
        <Row
          icon={Users}
          iconClass="bg-secondary text-secondary-foreground"
          title="Klub a'zolari"
          onClick={() => navigate("/club")}
        />
        {isStaff(me) && (
          <Row
            icon={Crown}
            iconClass="bg-warning text-warning-foreground"
            title="Admin paneli"
            subtitle="Arizalar, a'zolar, to'lovlar, e'lonlar"
            onClick={() => navigate("/admin")}
          />
        )}
      </Section>

      <Section
        title="Ko'rinish va his-tuyg'u"
        footer="«Avto» tanlansa, panel Telegram'ning yorug' yoki qorong'i rejimiga moslashadi."
      >
        <div className="flex items-center gap-3 px-4 pt-3">
          <span className="grid size-9 place-items-center rounded-xl bg-secondary text-secondary-foreground">
            <Palette className="size-5" />
          </span>
          <span className="text-[17px]">Rejim</span>
        </div>
        <ThemeSwitch />
        <Row
          icon={Volume2}
          iconClass="bg-brand text-brand-foreground"
          title="Tovush"
          subtitle="Belgilaganda va xabarlarda yumshoq ovoz"
          trailing={
            <Switch
              checked={prefs.sounds}
              onCheckedChange={(v) => {
                setFeedbackPrefs({ sounds: v })
                if (v) haptic.success()
              }}
            />
          }
        />
        <Row
          icon={Vibrate}
          iconClass="bg-primary text-primary-foreground"
          title="Titrash"
          subtitle="Tugma va belgilashlarda sezgi"
          trailing={
            <Switch
              checked={prefs.haptics}
              onCheckedChange={(v) => {
                setFeedbackPrefs({ haptics: v })
                if (v) haptic.success()
              }}
            />
          }
        />
      </Section>
    </div>
  )
}