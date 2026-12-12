import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useMe } from "@/lib/auth"
import { addDays, tashkentDate } from "@/lib/dates"
import { snoozeFor } from "@/lib/habit-utils"
import { supabase } from "@/lib/supabase"

export type Habit = {
  id: string
  title: string
  remind_at: string
  days_of_week: number[]
  snooze_minutes: number
  is_active: boolean
  created_at: string
  icon: string | null
}

export type Streak = {
  habit_id: string
  current_streak: number
  longest_streak: number
  longest_start: string | null
  longest_end: string | null
}
export type Log = { habit_id: string; log_date: string; done: boolean }

function errText(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e)
  if (msg.includes("not_entitled")) return "A'zolik faol emas. Avval to'lovni amalga oshiring."
  if (msg.includes("habit_limit_reached")) return "Odatlar soni chegaraga yetdi. Keraksizini o'chiring."
  if (msg.includes("bad_date")) return "Bu sanani belgilab bo'lmaydi."
  if (msg.includes("row-level security")) return "Bu amalga ruxsat yo'q."
  return "Xatolik yuz berdi. Qayta urinib ko'ring."
}

export function useHabits() {
  const me = useMe()
  return useQuery({
    queryKey: ["habits"],
    queryFn: async (): Promise<Habit[]> => {
      const { data, error } = await supabase
        .from("habits")
        .select("id,title,remind_at,days_of_week,snooze_minutes,is_active,created_at,icon")
        .eq("member_id", me.id) // adminlar uchun ham faqat o'z odatlari
        .is("deleted_at", null)
        .order("remind_at")
      if (error) throw error
      return data as Habit[]
    },
  })
}

export function useStreaks() {
  const me = useMe()
  return useQuery({
    queryKey: ["streaks"],
    queryFn: async (): Promise<Streak[]> => {
      const { data, error } = await supabase
        .from("habit_streaks_view")
        .select("habit_id,current_streak,longest_streak,longest_start,longest_end")
        .eq("member_id", me.id)
      if (error) throw error
      return data as Streak[]
    },
  })
}

export function useStreakMap() {
  const { data } = useStreaks()
  return new Map((data ?? []).map((s) => [s.habit_id, s]))
}

export function useLogs(days = 28) {
  const { data: habits } = useHabits()
  const ids = (habits ?? []).map((h) => h.id)
  return useQuery({
    queryKey: ["logs", days, ids.join(",")],
    enabled: ids.length > 0,
    queryFn: async (): Promise<Log[]> => {
      const since = addDays(tashkentDate(), -(days - 1))
      const all: Log[] = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from("habit_logs")
          .select("habit_id,log_date,done")
          .in("habit_id", ids)
          .gte("log_date", since)
          .order("log_date")
          .order("habit_id")
          .range(from, from + 999)
        if (error) throw error
        all.push(...(data as Log[]))
        if (!data || data.length < 1000) break
      }
      return all
    },
  })
}

function useRefreshAll() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ["habits"] })
    void qc.invalidateQueries({ queryKey: ["logs"] })
    void qc.invalidateQueries({ queryKey: ["streaks"] })
  }
}

// true = bajarildi, false = bajarilmadi, null = belgini olib tashlash
export function useSetLog() {
  const qc = useQueryClient()
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (v: { habitId: string; date: string; done: boolean | null }) => {
      const { error } = await supabase.rpc("set_habit_log", {
        p_habit_id: v.habitId,
        p_date: v.date,
        p_done: v.done,
      })
      if (error) throw error
    },
    // Darhol ko'rsatamiz (tezkor hissiyot), xato bo'lsa qaytaramiz
    onMutate: (v) => {
      qc.setQueriesData<Log[]>({ queryKey: ["logs"] }, (old) => {
        const rest = (old ?? []).filter((l) => !(l.habit_id === v.habitId && l.log_date === v.date))
        return v.done === null ? rest : [...rest, { habit_id: v.habitId, log_date: v.date, done: v.done }]
      })
    },
    onError: (e) => toast.error(errText(e)),
    onSettled: refresh,
  })
}

export function useSaveHabit() {
  const me = useMe()
  const refresh = useRefreshAll()
  return useMutation({
        mutationFn: async (v: {
      id?: string
      title: string
      remind_at: string
      days_of_week: number[]
      icon: string | null
    }) => {
      const fields = {
        title: v.title,
        remind_at: v.remind_at,
        days_of_week: v.days_of_week,
        snooze_minutes: snoozeFor(v.title),
        icon: v.icon,
      }
      const { error } = v.id
        ? await supabase.from("habits").update(fields).eq("id", v.id)
        : await supabase.from("habits").insert({ member_id: me.id, ...fields })
      if (error) throw error
    },
    onSuccess: () => toast.success("Odat saqlandi"),
    onError: (e) => toast.error(errText(e)),
    onSettled: refresh,
  })
}

export function useToggleActive() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (v: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("habits").update({ is_active: v.is_active }).eq("id", v.id)
      if (error) throw error
    },
    onSuccess: (_d, v) => toast.success(v.is_active ? "Odat qayta yoqildi" : "Odat to'xtatildi"),
    onError: (e) => toast.error(errText(e)),
    onSettled: refresh,
  })
}

export function useDeleteHabit() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("habits")
        .update({ deleted_at: new Date().toISOString(), is_active: false })
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => toast.success("Odat o'chirildi"),
    onError: (e) => toast.error(errText(e)),
    onSettled: refresh,
  })
}