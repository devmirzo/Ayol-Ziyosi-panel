import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { Toaster } from "sonner"
import { AppShell } from "@/components/app-shell"
import { AuthGate } from "@/components/auth-gate"
import { RequireStaff } from "@/components/require-staff"
import { AuthProvider } from "@/lib/auth"
import { useTheme } from "@/lib/theme"
import AdminLayout from "@/pages/admin/admin-layout"
import HabitsPage from "@/pages/habits"
import HomePage from "@/pages/home"
import ProfilePage from "@/pages/profile"
import Soon from "@/pages/soon"

function AppToaster() {
  const { mode } = useTheme()
  return <Toaster theme={mode} position="top-center" offset={16} />
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="habits" element={<HabitsPage />} />
              <Route path="stats" element={<Soon title="Natijalar" emoji="📊" />} />
              <Route path="club" element={<Soon title="Klub a'zolari" emoji="👭" />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="profile/payments" element={<Soon title="To'lovlar" emoji="🧾" />} />

              <Route
                path="admin"
                element={
                  <RequireStaff>
                    <AdminLayout />
                  </RequireStaff>
                }
              >
                <Route index element={<Soon title="Dashboard" emoji="📈" />} />
                <Route path="applications" element={<Soon title="Arizalar" emoji="📝" />} />
                <Route path="members" element={<Soon title="A'zolar" emoji="👥" />} />
                <Route path="payments" element={<Soon title="To'lovlar" emoji="💳" />} />
                <Route path="broadcasts" element={<Soon title="E'lonlar" emoji="📢" />} />
                <Route path="settings" element={<Soon title="Sozlamalar" emoji="⚙️" />} />
                <Route path="audit" element={<Soon title="Audit" emoji="🔍" />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthGate>
      <AppToaster />
    </AuthProvider>
  )
}