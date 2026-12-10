// Yorug'/qorong'i rejim: odatda Telegram'ga moslashadi, xohlasa foydalanuvchi o'zi tanlaydi.
import { useSyncExternalStore } from "react"
import { tg } from "@/lib/telegram"

export type ThemePref = "auto" | "light" | "dark"
const KEY = "ayolziyosi-theme"
const listeners = new Set<() => void>()

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    if (v === "light" || v === "dark" || v === "auto") return v
  } catch {
    /* xotiraga ruxsat yo'q */
  }
  return "auto"
}

let pref: ThemePref = readPref()

function systemMode(): "light" | "dark" {
  const t = tg()?.colorScheme
  if (t) return t
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

const resolveMode = () => (pref === "auto" ? systemMode() : pref)

export function applyTheme() {
  const mode = resolveMode()
  const root = document.documentElement
  root.classList.toggle("dark", mode === "dark")
  root.style.colorScheme = mode

  // Telegram sarlavhasi va fon rangini panel fonига moslaymiz
  const bg = getComputedStyle(root).getPropertyValue("--background").trim()
  try {
    const w = tg()
    if (w && bg) {
      w.setHeaderColor(bg)
      w.setBackgroundColor(bg)
    }
  } catch {
    /* eski Telegram versiyasi */
  }
  listeners.forEach((l) => l())
}

export function setThemePref(p: ThemePref) {
  pref = p
  try {
    localStorage.setItem(KEY, p)
  } catch {
    /* ahamiyatsiz */
  }
  applyTheme()
}

export function initTheme() {
  applyTheme()
  tg()?.onEvent("themeChanged", applyTheme)
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme)
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useTheme() {
  const snap = useSyncExternalStore(subscribe, () => `${pref}:${resolveMode()}`)
  const [p, m] = snap.split(":") as [ThemePref, "light" | "dark"]
  return { pref: p, mode: m, setPref: setThemePref }
}