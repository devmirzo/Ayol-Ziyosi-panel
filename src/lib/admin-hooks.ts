import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

const KEYS = [
  "admin-members", "admin-member", "admin-member-pay", "admin-dash", "admin-pending",
  "admin-expiring", "admin-payments", "admin-audit", "admin-broadcasts", "admin-recipients",
  "admin-settings", "my-payments",
]

// Admin amalidan keyin barcha tegishli ro'yxatlarni yangilash
export function useInvalidateAdmin() {
  const qc = useQueryClient()
  return () => {
    for (const k of KEYS) void qc.invalidateQueries({ queryKey: [k] })
  }
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}