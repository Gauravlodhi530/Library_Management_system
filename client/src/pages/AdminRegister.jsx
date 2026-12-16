import { useState, memo } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { setupAdmin } from '../services/authService'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import { BookIcon, EyeIcon, EyeOffIcon, MailIcon, UserIcon, ShieldIcon } from '../components/ui/Icons'

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  setupKey: '',
}

function validateForm(form) {
  const errors = {}

  if (!form.name.trim()) {
    errors.name = 'Name is required'
  } else if (form.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters'
  } else if (form.name.trim().length > 100) {
    errors.name = 'Name must be at most 100 characters'
  }

  if (!form.email.trim()) {
    errors.email = 'Email is required'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address'
  }

  if (!form.password) {
    errors.password = 'Password is required'
  } else if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters'
  } else if (form.password.length > 72) {
    errors.password = 'Password must be at most 72 characters'
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password'
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match'
  }

  if (!form.setupKey.trim()) {
    errors.setupKey = 'Setup key is required'
  }

  return errors
}

export default memo(function AdminRegister() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [globalError, setGlobalError] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)

  if (user) {
    return (
      <Navigate
        to={user.role === 'student' ? '/student/dashboard' : '/dashboard'}
        replace
      />
    )
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setGlobalError(null)

    const errors = validateForm(form)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }
    setFieldErrors({})

    // Send only the fields the backend expects — no role, isActive, or privilege fields
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      setupKey: form.setupKey.trim(),
    }

    setLoading(true)
    try {
      await setupAdmin(payload)
      navigate('/login', {
        state: { registrationSuccess: true },
        replace: true,
      })
    } catch (err) {
      if (err.fieldErrors && typeof err.fieldErrors === 'object') {
        const serverFieldErrors = {}
        for (const [field, msgs] of Object.entries(err.fieldErrors)) {
          if (Array.isArray(msgs) && msgs.length > 0) {
            serverFieldErrors[field] = msgs[0]
          }
        }
        if (Object.keys(serverFieldErrors).length > 0) {
          setFieldErrors(serverFieldErrors)
          return
        }
      }
      setGlobalError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Left visual panel — hidden on mobile */}
      <div className="hidden md:flex w-[49%] relative">
        <img
          src="/Study Smarter, Manage Better.png"
          alt="Library"
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover"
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
            <h1 className="text-2xl font-bold text-cream-50 tracking-tight">Admin Setup</h1>
            <p className="text-sand-300 text-xs mt-1">Initial admin setup — create the first administrator account</p>
          </div>

          {/* Glassmorphism Registration Card */}
          <div className="glass-elevated rounded-xl px-5 py-6 shadow-2xl">
            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              <Alert type="error" message={globalError} onDismiss={() => setGlobalError(null)} />

              <Input
                label="Full Name"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Administrator name"
                value={form.name}
                onChange={handleChange}
                error={fieldErrors.name}
                icon={UserIcon}
                required
                autoFocus
              />

              <Input
                label="Email Address"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="admin@library.com"
                value={form.email}
                onChange={handleChange}
                error={fieldErrors.email}
                icon={MailIcon}
                required
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="new-password"
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
                icon={ShieldIcon}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-sand-300 hover:text-gold-300 transition-colors p-1 rounded-md cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword
                      ? <EyeOffIcon className="w-3.5 h-3.5" />
                      : <EyeIcon className="w-3.5 h-3.5" />}
                  </button>
                }
              />

              <Input
                label="Confirm Password"
                type={showConfirm ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={handleChange}
                error={fieldErrors.confirmPassword}
                icon={ShieldIcon}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    className="text-sand-300 hover:text-gold-300 transition-colors p-1 rounded-md cursor-pointer"
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm
                      ? <EyeOffIcon className="w-3.5 h-3.5" />
                      : <EyeIcon className="w-3.5 h-3.5" />}
                  </button>
                }
              />

              <Input
                label="Setup Key"
                type="password"
                name="setupKey"
                autoComplete="off"
                placeholder="Enter the admin setup key"
                value={form.setupKey}
                onChange={handleChange}
                error={fieldErrors.setupKey}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                className="w-full mt-1"
              >
                {loading ? 'Creating account…' : 'Create Admin Account'}
              </Button>
            </form>

            <p className="text-center text-sand-400 text-xs mt-4">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-gold-300 hover:text-gold-200 font-medium transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>

          <p className="text-center text-sand-400 text-[11px] mt-4">
            Library Management System &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  )
})
