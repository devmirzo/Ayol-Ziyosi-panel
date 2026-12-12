import { useSyncExternalStore } from "react"

// ===== Sozlamalar (Profil → Ko'rinish va his-tuyg'u) =====
type Prefs = { haptics: boolean; sounds: boolean }
const KEY = "ayolziyosi-feedback"

function load(): Prefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v && typeof v === "object") return { haptics: v.haptics !== false, sounds: v.sounds !== false }
  } catch {
    /* xotiraga ruxsat yo'q */
  }
  return { haptics: true, sounds: true }
}

let prefs: Prefs = load()
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function setFeedbackPrefs(p: Partial<Prefs>) {
  prefs = { ...prefs, ...p }
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs))
  } catch {
    /* ahamiyatsiz */
  }
  listeners.forEach((l) => l())
}

export function useFeedbackPrefs(): Prefs {
  const s = useSyncExternalStore(subscribe, () => `${prefs.haptics}|${prefs.sounds}`)
  const [h, so] = s.split("|")
  return { haptics: h === "true", sounds: so === "true" }
}

// ===== Vibratsiya (Telegram haptic, bo'lmasa Android vibratsiyasi) =====
type Kind = "light" | "medium" | "heavy" | "select" | "success" | "warning" | "error"
type TgHaptic = {
  impactOccurred(style: "light" | "medium" | "heavy"): void
  notificationOccurred(type: "success" | "warning" | "error"): void
  selectionChanged(): void
}

let lastBuzz = 0

function buzz(kind: Kind) {
  if (!prefs.haptics) return
  const now = Date.now()
  // Bir bosishda ikki marta titramasligi uchun
  if ((kind === "light" || kind === "select") && now - lastBuzz < 300) return
  lastBuzz = now

  const h = (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: TgHaptic } } }).Telegram
    ?.WebApp?.HapticFeedback
  try {
    if (h) {
      if (kind === "select") h.selectionChanged()
      else if (kind === "success" || kind === "warning" || kind === "error") h.notificationOccurred(kind)
      else h.impactOccurred(kind)
      return
    }
    const pattern: Record<Kind, number | number[]> = {
      light: 8, select: 6, medium: 16, heavy: 28,
      success: [12, 50, 20], warning: [20, 60, 20], error: [30, 50, 30, 50, 30],
    }
    navigator.vibrate?.(pattern[kind])
  } catch {
    /* qurilma qo'llamaydi */
  }
}

// ===== Tovush (Web Audio, yumshoq va qisqa) =====
let audioCtx: AudioContext | null = null

function ctx(): AudioContext | null {
  try {
    if (!audioCtx) {
      const C =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!C) return null
      audioCtx = new C()
    }
    if (audioCtx.state === "suspended") void audioCtx.resume()
    return audioCtx
  } catch {
    return null
  }
}

function tone(freq: number, at: number, dur: number, vol = 0.1, type: OscillatorType = "sine") {
  const a = ctx()
  if (!a) return
  const t0 = a.currentTime + at
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t0)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g)
  g.connect(a.destination)
  o.start(t0)
  o.stop(t0 + dur + 0.03)
}

const sounds = {
  tick: () => tone(1200, 0, 0.03, 0.035),
  success: () => {
    tone(659.25, 0, 0.14, 0.1)
    tone(880, 0.09, 0.22, 0.1)
  },
  done: () => {
    tone(523.25, 0, 0.12, 0.11)
    tone(659.25, 0.07, 0.12, 0.11)
    tone(783.99, 0.14, 0.24, 0.11)
  },
  undo: () => {
    tone(587.33, 0, 0.1, 0.08)
    tone(440, 0.07, 0.16, 0.08)
  },
  error: () => {
    tone(220, 0, 0.12, 0.09, "triangle")
    tone(185, 0.13, 0.2, 0.09, "triangle")
  },
  celebrate: () => {
    tone(523.25, 0, 0.12, 0.11)
    tone(659.25, 0.08, 0.12, 0.11)
    tone(783.99, 0.16, 0.12, 0.11)
    tone(1046.5, 0.24, 0.34, 0.12)
  },
}

function play(name: keyof typeof sounds) {
  if (!prefs.sounds || document.hidden) return
  sounds[name]()
}

// ===== Ilovada ishlatiladigan "fx" =====
export const fx = {
  tap: () => buzz("light"),
  select: () => {
    buzz("select")
    play("tick")
  },
  success: () => {
    buzz("success")
    play("success")
  },
  error: () => {
    buzz("error")
    play("error")
  },
  done: () => {
    buzz("medium")
    play("done")
  },
  undo: () => {
    buzz("light")
    play("undo")
  },
  celebrate: () => {
    buzz("success")
    play("celebrate")
  },
}

// Hamma tugma, havola va almashtirgichlarda bosish bilan yengil titrash
export function initFeedback() {
  document.addEventListener(
    "pointerdown",
    (e) => {
      const el = (e.target as Element | null)?.closest?.("button, a, [role='tab'], [role='switch']")
      if (!el || (el as HTMLButtonElement).disabled || el.closest("[data-silent]")) return
      buzz("light")
    },
    { passive: true, capture: true }
  )
}