import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import Spinner from './components/ui/Spinner'

const Login = lazy(() => import('./pages/Login'))
const AdminRegister = lazy(() => import('./pages/AdminRegister'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Students = lazy(() => import('./pages/Students'))
const StudentProfile = lazy(() => import('./pages/StudentProfile'))
const Plans = lazy(() => import('./pages/Plans'))
const Memberships = lazy(() => import('./pages/Memberships'))
const Payments = lazy(() => import('./pages/Payments'))
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'))
const StudentSettings = lazy(() => import('./pages/student/StudentSettings'))
const NotFound = lazy(() => import('./pages/NotFound'))

function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center bg-forest-950">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sand-300 text-xs animate-pulse">Loading…</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/admin/register" element={<AdminRegister />} />

              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route element={<AppLayout />}>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/students" element={<Students />} />
                  <Route path="/students/:id" element={<StudentProfile />} />
                  <Route path="/plans" element={<Plans />} />
                  <Route path="/memberships" element={<Memberships />} />
                  <Route path="/payments" element={<Payments />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                <Route element={<AppLayout />}>
                  <Route path="/student/dashboard" element={<StudentDashboard />} />
                  <Route path="/student/profile" element={<StudentSettings />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
