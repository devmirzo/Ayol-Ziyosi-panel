import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"
import { isStaff } from "@/lib/access"
import { useMe } from "@/lib/auth"

export function RequireStaff({ children }: { children: ReactNode }) {
  const me = useMe()
  return isStaff(me) ? <>{children}</> : <Navigate to="/" replace />
}