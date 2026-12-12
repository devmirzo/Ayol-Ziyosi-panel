import { useQuery } from "@tanstack/react-query"
import { NavLink, Outlet } from "react-router-dom"
import { PageHeader } from "@/components/ios"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

const items = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/applications", label: "Arizalar", end: false },
  { to: "/admin/members", label: "A'zolar", end: false },
  { to: "/admin/payments", label: "To'lovlar", end: false },
  { to: "/admin/broadcasts", label: "E'lonlar", end: false },
  { to: "/admin/settings", label: "Sozlamalar", end: false },
  { to: "/admin/audit", label: "Audit", end: false },
]

export default function AdminLayout() {
  const { data: pending } = useQuery({
    queryKey: ["admin-pending"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { count } = await supabase
        .from("registrations")
        .select("id", { count: "exact", head: true })
        .eq("status", "submitted")
      return count ?? 0
    },
  })

  return (
    <div>
      <PageHeader title="Admin" />
      <nav className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
        {items.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            end={i.end}
            replace
            className={({ isActive }) =>
              cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )
            }
          >
            {i.label}
            {i.to === "/admin/applications" && !!pending && (
              <span className="grid min-w-5 place-items-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold leading-5 text-white">
                {pending}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}