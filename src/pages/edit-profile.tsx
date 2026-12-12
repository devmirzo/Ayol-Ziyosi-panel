import { useEffect, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Briefcase, Cake, Eye, ImageIcon, Loader2, PenLine, Target, UserRound, type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { PageHeader, Section } from "@/components/ios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAuth, useMe } from "@/lib/auth"
import { supabase } from "@/lib/supabase"

type Form = {
  name: string
  age: string
  occupation: string
  goal: string
  about: string
  isPublic: boolean
}

function Field({ icon: Icon, label, error, hint, children }: {
  icon: LucideIcon
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2 px-4 py-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4 text-muted-foreground" /> {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export default function EditProfilePage() {
  const me = useMe()
  const { refreshMe } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [form, setForm] = useState<Form | null>(null)

  const { data: intro, isLoading } = useQuery({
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

  useEffect(() => {
    if (isLoading || form) return
    setForm({
      name: me.full_name,
      age: intro?.age ? String(intro.age) : "",
      occupation: intro?.occupation ?? "",
      goal: intro?.goal ?? "",
      about: intro?.about ?? "",
      isPublic: intro?.is_public ?? false,
    })
  }, [isLoading, intro, form, me.full_name])

  const save = useMutation({
    mutationFn: async (f: Form) => {
      if (f.name.trim() !== me.full_name) {
        const { error } = await supabase.from("members").update({ full_name: f.name.trim() }).eq("id", me.id)
        if (error) throw error
      }
      const fields = {
        age: f.age ? Number(f.age) : null,
        occupation: f.occupation.trim() || null,
        goal: f.goal.trim() || null,
        about: f.about.trim() || null,
        is_public: f.isPublic,
      }
      const { data: ex } = await supabase.from("intros").select("member_id").eq("member_id", me.id).maybeSingle()
      const { error } = ex
        ? await supabase.from("intros").update(fields).eq("member_id", me.id)
        : await supabase.from("intros").insert({ member_id: me.id, ...fields })
      if (error) throw error
    },
    onSuccess: async () => {
      await refreshMe()
      void qc.invalidateQueries({ queryKey: ["intro"] })
      void qc.invalidateQueries({ queryKey: ["club"] })
      toast.success("Saqlandi")
      navigate(-1)
    },
    onError: () => toast.error("Saqlab bo'lmadi. Qayta urinib ko'ring."),
  })

  if (!form) {
    return (
      <>
        <PageHeader title="Tanishtiruv" />
        <div className="flex justify-center p-10">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      </>
    )
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v })

  const age = form.age ? Number(form.age) : null
  const errors: Partial<Record<keyof Form, string>> = {}
  const nm = form.name.trim().length
  if (nm < 2 || nm > 60) errors.name = "Ism 2 dan 60 belgigacha bo'lishi kerak"
  if (age !== null && (!Number.isInteger(age) || age < 14 || age > 90)) errors.age = "Yosh 14 dan 90 gacha bo'lishi kerak"
  const oc = form.occupation.trim().length
  if (oc > 100) errors.occupation = "Ko'pi bilan 100 belgi"
  const gl = form.goal.trim().length
  if (gl > 300) errors.goal = "Ko'pi bilan 300 belgi"
  const ab = form.about.trim().length
  if (ab > 600) errors.about = "Ko'pi bilan 600 belgi"
  const valid = Object.keys(errors).length === 0

  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="Tanishtiruv" subtitle="Klub a'zolariga ko'rinadigan ma'lumotlar" />

      <Section>
        <Field icon={UserRound} label="Ism" error={errors.name}>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={60} className="h-11 rounded-xl text-base" />
        </Field>
        <Field icon={Cake} label="Yosh" error={errors.age}>
          <Input
            value={form.age}
            onChange={(e) => set("age", e.target.value.replace(/\D/g, "").slice(0, 2))}
            inputMode="numeric"
            placeholder="Masalan: 28"
            className="h-11 rounded-xl text-base"
          />
        </Field>
        <Field icon={Briefcase} label="Kasb" error={errors.occupation}>
          <Input value={form.occupation} onChange={(e) => set("occupation", e.target.value)} maxLength={100} placeholder="Masalan: shifokor" className="h-11 rounded-xl text-base" />
        </Field>
        <Field icon={Target} label="Klubga kelish maqsadi" error={errors.goal} hint={`${gl}/300`}>
          <Textarea value={form.goal} onChange={(e) => set("goal", e.target.value)} rows={3} className="rounded-xl text-base" />
        </Field>
        <Field icon={PenLine} label="O'zim haqimda" error={errors.about} hint={`${ab}/600`}>
          <Textarea value={form.about} onChange={(e) => set("about", e.target.value)} rows={4} className="rounded-xl text-base" />
        </Field>
      </Section>

      <Section footer="Rasmni o'zgartirish uchun botda /intro buyrug'idan foydalaning.">
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground">
            <Eye className="size-[18px]" />
          </span>
          <span className="flex-1">
            <span className="block text-[15px]">A'zolar ro'yxatida ko'rinsin</span>
            <span className="block text-xs text-muted-foreground">Klub a'zolari profilingizni ko'ra oladi</span>
          </span>
          <Switch checked={form.isPublic} onCheckedChange={(v) => set("isPublic", v)} />
        </div>
        <div className="flex items-center gap-3 px-4 py-3 text-sm text-muted-foreground">
          <ImageIcon className="size-4" /> Rasm faqat botda almashtiriladi
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-3 px-4">
        <Button variant="secondary" className="h-12 rounded-xl" onClick={() => navigate(-1)}>
          Bekor qilish
        </Button>
        <Button className="h-12 rounded-xl" disabled={!valid || save.isPending} onClick={() => save.mutate(form)}>
          {save.isPending && <Loader2 className="size-4 animate-spin" />}
          Saqlash
        </Button>
      </div>
    </div>
  )
}