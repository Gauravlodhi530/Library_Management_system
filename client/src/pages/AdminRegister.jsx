import { useState, memo } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { setupAdmin } from '../services/authService'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Alert from '../components/ui/Alert'
import { BookIcon, EyeIcon, EyeOffIcon } from '../components/ui/Icons'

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
          <p className="text-sand-300 text-xs mt-1">Initial admin setup — create the first administrator account</p>
        </div>

        {/* Glassmorphism Registration Card */}
        <div className="glass-elevated rounded-xl px-5 sm:px-6 py-6 shadow-2xl border border-sand-300/18">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
  )
})
