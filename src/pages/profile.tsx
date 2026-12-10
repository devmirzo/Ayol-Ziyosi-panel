import { useNavigate } from "react-router-dom"
import { Crown, Palette, Receipt } from "lucide-react"
import { Avatar, PageHeader, Row, Section, StatusPill } from "@/components/ios"
import { ThemeSwitch } from "@/components/theme-switch"
import { isStaff } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { dateUz } from "@/lib/format"
import { tg } from "@/lib/telegram"

export default function ProfilePage() {
  const me = useMe()
  const navigate = useNavigate()
  const photo = tg()?.initDataUnsafe.user?.photo_url

  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="Profil" />

      <div className="px-4">
        <div className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
          <Avatar name={me.full_name} src={photo} size={60} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{me.full_name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {me.username ? `@${me.username}` : "Telegram"}
            </p>
          </div>
        </div>
      </div>

      <Section title="A'zolik">
        <Row title="Holat" trailing={<StatusPill status={me.status} />} />
        <Row title="Muddat tugashi" trailing={dateUz(me.subscription_until)} />
        <Row
          icon={Receipt}
          iconClass="bg-brand text-brand-foreground"
          title="To'lovlar tarixi"
          onClick={() => navigate("/profile/payments")}
        />
      </Section>

      {isStaff(me) && (
        <Section title="Boshqaruv">
          <Row
            icon={Crown}
            iconClass="bg-warning text-warning-foreground"
            title="Admin paneli"
            subtitle="Arizalar, a'zolar, to'lovlar, e'lonlar"
            onClick={() => navigate("/admin")}
          />
        </Section>
      )}

      <Section
        title="Ko'rinish"
        footer="«Avto» tanlansa, panel Telegram'ning yorug' yoki qorong'i rejimiga moslashadi."
      >
        <div className="flex items-center gap-3 px-4 pt-3">
          <span className="grid size-8 place-items-center rounded-lg bg-secondary text-secondary-foreground">
            <Palette className="size-[18px]" />
          </span>
          <span className="text-[15px]">Rejim</span>
        </div>
        <ThemeSwitch />
      </Section>
    </div>
  )
}