import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { Toaster } from "sonner"
import { AppShell } from "@/components/app-shell"
import { AuthGate } from "@/components/auth-gate"
import { RequireStaff } from "@/components/require-staff"
import { AuthProvider } from "@/lib/auth"
import { useTheme } from "@/lib/theme"
import AdminLayout from "@/pages/admin/admin-layout"
import ClubPage from "@/pages/club"
import EditProfilePage from "@/pages/edit-profile"
import HabitsPage from "@/pages/habits"
import HomePage from "@/pages/home"
import PaymentsPage from "@/pages/payments"
import ProfilePage from "@/pages/profile"
import Soon from "@/pages/soon"
import StatsPage from "@/pages/stats"
import AdminApplications from "@/pages/admin/applications"
import AdminDashboard from "@/pages/admin/dashboard"
import AdminAudit from "@/pages/admin/audit"
import AdminBroadcasts from "@/pages/admin/broadcasts"
import AdminMembers from "@/pages/admin/members"
import AdminPayments from "@/pages/admin/payments"
import AdminSettings from "@/pages/admin/settings"
import MorePage from "@/pages/more"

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
              <Route path="stats" element={<StatsPage />} />
              <Route path="club" element={<ClubPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="profile/edit" element={<EditProfilePage />} />
              <Route path="profile/payments" element={<PaymentsPage />} />
              <Route path="more" element={<MorePage />} />

              <Route
                path="admin"
                element={
                  <RequireStaff>
                    <AdminLayout />
                  </RequireStaff>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="applications" element={<AdminApplications />}  />
                <Route path="members" element={<AdminMembers />} />
                <Route path="broadcasts" element={<AdminBroadcasts />} />
                <Route path="payments" element={<AdminPayments />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="audit" element={<AdminAudit />} />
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