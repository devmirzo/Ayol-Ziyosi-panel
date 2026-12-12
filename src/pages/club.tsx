import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Briefcase, ChevronRight, Lock, Quote, Search, Target, Users } from "lucide-react"
import { PageHeader, Section } from "@/components/ios"
import { TgAvatar } from "@/components/tg-avatar"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { isEntitled } from "@/lib/access"
import { useMe } from "@/lib/auth"
import { openBot } from "@/lib/bot"
import { supabase } from "@/lib/supabase"
import { haptic } from "@/lib/telegram"

type ClubMember = {
  id: string
  full_name: string
  occupation: string | null
  goal: string | null
  about: string | null
  photo_file_id: string | null
}

function Info({ icon: Icon, label, text }: { icon: typeof Briefcase; label: string; text: string }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="whitespace-pre-line break-words text-[15px]">{text}</p>
      </div>
    </div>
  )
}

export default function ClubPage() {
  const me = useMe()
  const entitled = isEntitled(me)
  const [q, setQ] = useState("")
  const [open, setOpen] = useState<ClubMember | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ["club"],
    enabled: entitled,
    queryFn: async (): Promise<ClubMember[]> => {
      const { data, error } = await supabase
        .from("public_members")
        .select("id,full_name,occupation,goal,about,photo_file_id")
        .order("full_name")
      if (error) throw error
      return data as ClubMember[]
    },
  })

  if (!entitled) {
    return (
      <>
        <PageHeader title="Klub a'zolari" />
        <div className="px-4">
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <Lock className="size-7" />
            </span>
            <p className="mt-3 font-semibold">Faqat faol a'zolar uchun</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Klub a'zolari bilan tanishish uchun a'zolikni faollashtiring.
            </p>
            <Button className="mt-4 rounded-full" onClick={openBot}>Botga o'tish</Button>
          </div>
        </div>
      </>
    )
  }

  const list = (data ?? []).filter((m) => m.full_name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="space-y-4 pb-4">
      <PageHeader title="Klub a'zolari" subtitle={data ? `${data.length} ta a'zo` : undefined} />

      <div className="px-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ism bo'yicha qidirish"
            className="h-11 rounded-xl bg-muted pl-10 text-base"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : list.length === 0 ? (
        <div className="px-4">
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm ring-1 ring-border/60">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-7" />
            </span>
            <p className="mt-3 text-sm text-muted-foreground">
              {q ? "Hech kim topilmadi." : "Hozircha ochiq profillar yo'q."}
            </p>
          </div>
        </div>
      ) : (
        <Section>
          {list.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                haptic.tap()
                setOpen(m)
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted/70"
            >
              <TgAvatar name={m.full_name} fileId={m.photo_file_id} size={44} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[15px] font-medium">{m.full_name}</span>
                  {m.id === me.id && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                      Siz
                    </span>
                  )}
                </span>
                {m.occupation && <span className="block truncate text-xs text-muted-foreground">{m.occupation}</span>}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
            </button>
          ))}
        </Section>
      )}

      <Drawer open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DrawerContent className="max-h-[92svh]">
          {open && (
            <div className="space-y-5 overflow-y-auto px-5 pb-6 pt-2 safe-bottom">
              <div className="flex flex-col items-center gap-2 text-center">
                <TgAvatar name={open.full_name} fileId={open.photo_file_id} size={96} />
                <DrawerTitle className="text-xl font-semibold">{open.full_name}</DrawerTitle>
                <DrawerDescription>{open.occupation ?? "Klub a'zosi"}</DrawerDescription>
              </div>
              <div className="space-y-4 rounded-2xl bg-muted/50 p-4">
                {open.occupation && <Info icon={Briefcase} label="Kasbi" text={open.occupation} />}
                {open.goal && <Info icon={Target} label="Klubga kelish maqsadi" text={open.goal} />}
                {open.about && <Info icon={Quote} label="O'zi haqida" text={open.about} />}
                {!open.occupation && !open.goal && !open.about && (
                  <p className="text-center text-sm text-muted-foreground">Qo'shimcha ma'lumot yo'q.</p>
                )}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  )
}