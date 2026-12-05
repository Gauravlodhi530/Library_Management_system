import { useState, memo } from 'react'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { login as apiLogin, studentLogin } from '../services/authService'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import { BookIcon, EyeIcon, EyeOffIcon, ShieldIcon, UserIcon } from '../components/ui/Icons'

export default memo(function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, login } = useAuth()
  const toast = useToast()
  const [portalRole, setPortalRole] = useState('admin')
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const registrationSuccess = location.state?.registrationSuccess ?? false

  if (user) {
    return (
      <Navigate
        to={user.role === 'student' ? '/student/dashboard' : '/dashboard'}
        replace
      />
    )
  }

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const switchRole = (nextRole) => {
    setPortalRole(nextRole)
    setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (portalRole === 'student') {
        const { data } = await studentLogin(form)
        login(data.data)
        toast.success(`Welcome back, ${data.data?.fullName ?? 'Student'}`)
        navigate('/student/dashboard')
      } else {
        const { data } = await apiLogin(form)
        login(data.data)
        toast.success(`Welcome back, ${data.data?.name ?? 'Admin'}`)
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden bg-animated">
      {/* Ambient Emerald & Royal Gold backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute w-[520px] h-[520px] rounded-full -top-36 -left-36 opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(15,91,76,0.55) 0%, transparent 70%)' }}
        />
        <div
          className="absolute w-[380px] h-[380px] rounded-full top-1/4 -right-24 opacity-15"
          style={{ background: 'radial-gradient(circle, rgba(201,168,76,0.38) 0%, transparent 70%)' }}
        />
        <div
          className="absolute w-[320px] h-[320px] rounded-full -bottom-24 left-1/3 opacity-25"
          style={{ background: 'radial-gradient(circle, rgba(30,71,56,0.65) 0%, transparent 70%)' }}
        />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(245,240,230,1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(245,240,230,1) 1px, transparent 1px)`,
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="w-full max-w-sm relative animate-fade-in">
        {/* Brand header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-13 h-13 rounded-xl
            bg-gradient-to-br from-gold-300 via-gold-400 to-gold-600 mb-3 shadow-md
            border border-gold-200/40">
            <BookIcon className="w-6.5 h-6.5 text-forest-950" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-cream-50 tracking-tight">LibraryMS</h1>
          <p className="text-sand-300 text-xs mt-1">
            {portalRole === 'student'
              ? 'Student Portal — Access your membership & profile'
              : 'Administrator Portal — Sign in to manage your library'}
          </p>
        </div>

        {/* Glassmorphism Login Card */}
        <div className="glass-elevated rounded-xl px-5 sm:px-6 py-6 shadow-2xl border border-sand-300/18">
          {/* Role Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-forest-950/60 border border-sand-300/12 mb-4">
            <button
              type="button"
              onClick={() => switchRole('admin')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                portalRole === 'admin'
                  ? 'bg-gold-500/20 text-gold-200 border border-gold-500/40 shadow-sm'
                  : 'text-sand-300 hover:text-cream-100 border border-transparent'
              }`}
            >
              <ShieldIcon className="w-3.5 h-3.5" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => switchRole('student')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                portalRole === 'student'
                  ? 'bg-gold-500/20 text-gold-200 border border-gold-500/40 shadow-sm'
                  : 'text-sand-300 hover:text-cream-100 border border-transparent'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              Student
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Alert type="error" message={error} onDismiss={() => setError(null)} />
            {registrationSuccess && (
              <Alert
                type="success"
                message="Account created! Sign in with your new credentials."
              />
            )}

            <Input
              label="Email Address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder={portalRole === 'student' ? 'student@example.com' : 'admin@library.com'}
              value={form.email}
              onChange={handleChange}
              required
              autoFocus
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-sand-300 hover:text-gold-300 transition-colors p-1 rounded-md cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
                </button>
              }
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full mt-1"
            >
              {loading
                ? 'Signing in…'
                : portalRole === 'student'
                ? 'Sign In as Student'
                : 'Sign In to Console'}
            </Button>
          </form>

          {portalRole === 'admin' && (
            <p className="text-center text-sand-400 text-xs mt-4">
              First time here?{' '}
              <Link
                to="/admin/register"
                className="text-gold-300 hover:text-gold-200 font-medium transition-colors"
              >
                Set up admin account
              </Link>
            </p>
          )}
        </div>

        <p className="text-center text-sand-400 text-[11px] mt-4">
          Library Management System &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
})
