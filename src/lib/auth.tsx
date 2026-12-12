import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { inTelegram, tg } from "@/lib/telegram"
import { setAccessToken, supabase } from "@/lib/supabase"

export type Role = "member" | "admin" | "owner"
export type Status = "pending" | "active" | "expired" | "banned"

export type Me = {
  id: string
  telegram_id: number
  username: string | null
  full_name: string
  role: Role
  status: Status
  subscription_until: string | null
  timezone: string
}

export type AuthState =
  | { kind: "loading" }
  | { kind: "not_telegram" }
  | { kind: "not_registered" }
  | { kind: "banned" }
  | { kind: "error"; message: string }
  | { kind: "ready"; me: Me }

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/auth-telegram`
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string
const ME_COLUMNS = "id,telegram_id,username,full_name,role,status,subscription_until,timezone"

type LoginOk = { token: string; exp: number; member_id: string }

async function login(): Promise<LoginOk | { error: string }> {
  let body: Record<string, unknown> | null = null
  if (inTelegram()) {
    body = { initData: tg()!.initData }
  } else if (
    import.meta.env.DEV &&
    import.meta.env.VITE_DEV_TELEGRAM_ID &&
    import.meta.env.VITE_DEV_LOGIN_SECRET
  ) {
    // Faqat lokal sinov (npm run dev). Ishlab chiqarish (production) build'ida ishlamaydi.
    body = {
      dev: true,
      telegram_id: Number(import.meta.env.VITE_DEV_TELEGRAM_ID),
      dev_secret: import.meta.env.VITE_DEV_LOGIN_SECRET,
    }
  }
  if (!body) return { error: "not_telegram" }

  try {
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: ANON },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { error: data.error ?? `http_${res.status}` }
    return data as LoginOk
  } catch {
    return { error: "network" }
  }
}

const errorTexts: Record<string, string> = {
  invalid_init_data: "Telegram ma'lumotlari tasdiqlanmadi. Panelni botdan qayta oching.",
  no_init_data: "Telegram ma'lumotlari topilmadi. Panelni botdan qayta oching.",
  network: "Internet bilan aloqa yo'q. Qayta urinib ko'ring.",
  server_not_configured: "Server sozlanmagan. Administratorga xabar bering.",
  forbidden: "Lokal kirish rad etildi (DEV_LOGIN_SECRET tekshiring).",
}

function mapError(code: string): AuthState {
  if (code === "not_telegram") return { kind: "not_telegram" }
  if (code === "not_registered") return { kind: "not_registered" }
  if (code === "banned") return { kind: "banned" }
  return { kind: "error", message: errorTexts[code] ?? `Xatolik: ${code}` }
}

// Token tugashidan 5 daqiqa oldin jimgina yangilanadi
let refreshTimer: number | undefined
function scheduleRefresh(exp: number, onFail: () => void) {
  window.clearTimeout(refreshTimer)
  const ms = Math.max(60_000, exp * 1000 - Date.now() - 5 * 60_000)
  refreshTimer = window.setTimeout(async () => {
    const r = await login()
    if ("token" in r) {
      setAccessToken(r.token)
      scheduleRefresh(r.exp, onFail)
    } else {
      onFail()
    }
  }, ms)
}

type Ctx = { state: AuthState; retry: () => void; refreshMe: () => Promise<void> }
const AuthContext = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ kind: "loading" })

  const start = useCallback(async () => {
    setState({ kind: "loading" })
    const r = await login()
    if (!("token" in r)) {
      setState(mapError(r.error))
      return
    }
    setAccessToken(r.token)
    scheduleRefresh(r.exp, () =>
      setState({ kind: "error", message: "Seans tugadi. Panelni qayta oching." })
    )

    const { data, error } = await supabase
      .from("members")
      .select(ME_COLUMNS)
      .eq("id", r.member_id)
      .single()
    if (error || !data) {
      setState({
        kind: "error",
        message: `Profil yuklanmadi${error ? ` (${error.message})` : ""}`,
      })
      return
    }
    setState({ kind: "ready", me: data as Me })
  }, [])

  useEffect(() => {
    void start()
    return () => window.clearTimeout(refreshTimer)
  }, [start])

  // Profil o'zgargach (masalan, ism) ma'lumotni qayta yuklash
  const refreshMe = useCallback(async () => {
    if (state.kind !== "ready") return
    const { data } = await supabase.from("members").select(ME_COLUMNS).eq("id", state.me.id).single()
    if (data) setState({ kind: "ready", me: data as Me })
  }, [state])

  return (
    <AuthContext.Provider value={{ state, retry: start, refreshMe }}>{children}</AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("AuthProvider topilmadi")
  return ctx
}

// Faqat AuthGate ichida (kirgandan keyin) ishlatiladi
export function useMe(): Me {
  const { state } = useAuth()
  if (state.kind !== "ready") throw new Error("Foydalanuvchi hali kirmagan")
  return state.me
}