import { useState, memo } from 'react'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { login as apiLogin, studentLogin } from '../services/authService'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import { BookIcon, EyeIcon, EyeOffIcon, ShieldIcon, UserIcon, MailIcon } from '../components/ui/Icons'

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
    <div className="flex h-screen w-full overflow-hidden">
      {/* Left visual panel — hidden on mobile */}
      <div className="hidden md:flex w-[49%] relative">
        <img
          src={portalRole === 'admin' ? '/Admin Dashboard Office.png' : '/Study Smarter, Manage Better.png'}
          alt={portalRole === 'admin' ? 'Admin Dashboard' : 'Library'}
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover transition-opacity duration-500"
        />
      </div>

      {/* Right authentication panel */}
      <div
        className="flex flex-1 md:w-[51%] flex-col items-center justify-center overflow-y-auto px-4 py-8"
        style={{ background: 'linear-gradient(160deg, #064e3b 0%, #065f46 45%, #0a2e22 100%)' }}
      >
        <div className="w-full max-w-sm">
          {/* Brand header */}
          <div className="text-center mb-5">
            <div
              className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3 shadow-md"
              style={{ background: 'linear-gradient(135deg, #d6b968 0%, #c9a84c 50%, #ad8c34 100%)', border: '1px solid rgba(230,205,130,0.35)' }}
            >
              <BookIcon className="w-6 h-6 text-forest-950" />
            </div>
            <h1 className="text-2xl font-bold text-cream-50 tracking-tight">Welcome Back</h1>
            <p className="text-sand-300 text-xs mt-1">
              {portalRole === 'student'
                ? 'Student Portal — Access your membership & profile'
                : 'Administrator Portal — Sign in to manage your library'}
            </p>
          </div>

          {/* Glassmorphism card */}
          <div className="glass-elevated rounded-xl px-5 py-6 shadow-2xl">
            {/* Role Switcher */}
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-lg mb-4"
              style={{ background: 'rgba(4,20,14,0.55)', border: '1px solid rgba(217,205,186,0.1)' }}
            >
              <button
                type="button"
                onClick={() => switchRole('admin')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  portalRole === 'admin'
                    ? 'text-gold-200 border border-gold-500/40 shadow-sm'
                    : 'text-sand-300 hover:text-cream-100 border border-transparent'
                }`}
                style={portalRole === 'admin' ? { background: 'rgba(201,168,76,0.18)' } : {}}
              >
                <ShieldIcon className="w-3.5 h-3.5" />
                Admin Login
              </button>
              <button
                type="button"
                onClick={() => switchRole('student')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  portalRole === 'student'
                    ? 'text-gold-200 border border-gold-500/40 shadow-sm'
                    : 'text-sand-300 hover:text-cream-100 border border-transparent'
                }`}
                style={portalRole === 'student' ? { background: 'rgba(201,168,76,0.18)' } : {}}
              >
                <UserIcon className="w-3.5 h-3.5" />
                Student Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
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
                icon={MailIcon}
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
                icon={ShieldIcon}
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

              {/* Remember me + Forgot password */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="w-3.5 h-3.5 rounded accent-amber-500 cursor-pointer"
                  />
                  <span className="text-[11px] text-sand-300">Remember Me</span>
                </label>
                <span className="text-[11px] text-gold-300 hover:text-gold-200 transition-colors cursor-pointer">
                  Forgot Password?
                </span>
              </div>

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
                  Register Now
                </Link>
              </p>
            )}
          </div>

          <p className="text-center text-sand-400 text-[11px] mt-4">
            Library Management System &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  )
})
