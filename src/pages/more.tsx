import { useNavigate } from "react-router-dom"
import { Crown, MessageCircle, Pencil, Receipt, UserRound, Users } from "lucide-react"
import { PageHeader, Row, Section, StatusPill } from "@/components/ios"
import { isStaff } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"

export default function MorePage() {
  const me = useMe()
  const navigate = useNavigate()
  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="Ko'proq" />

      <Section title="Hisob">
        <Row
          icon={UserRound}
          iconClass="bg-primary text-primary-foreground"
          title="Profil"
          subtitle={me.full_name}
          onClick={() => navigate("/profile")}
        />
        <Row
          icon={Pencil}
          iconClass="bg-secondary text-secondary-foreground"
          title="Tanishtiruvni tahrirlash"
          onClick={() => navigate("/profile/edit")}
        />
        <Row
          icon={Receipt}
          iconClass="bg-brand text-brand-foreground"
          title="To'lovlar"
          trailing={<StatusPill status={me.status} />}
          onClick={() => navigate("/profile/payments")}
        />
      </Section>

      <Section title="Klub">
        <Row
          icon={Users}
          iconClass="bg-brand text-brand-foreground"
          title="Klub a'zolari"
          subtitle="Hamfikrlar bilan tanishing"
          onClick={() => navigate("/club")}
        />
        <Row
          icon={MessageCircle}
          iconClass="bg-secondary text-secondary-foreground"
          title="Botga o'tish"
          subtitle="Eslatmalar va chek yuborish"
          onClick={openBot}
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
    </div>
  )
}