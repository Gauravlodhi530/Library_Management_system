import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import {
  getOwnProfile,
  updateOwnProfile,
  changeOwnPassword,
} from '../../services/studentService'
import { formatDate } from '../../utils/format'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import PageHeader from '../../components/ui/PageHeader'
import {
  ArrowLeftIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldIcon,
  UserIcon,
} from '../../components/ui/Icons'

const EMPTY_PROFILE = {
  fullName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: 'prefer_not_to_say',
  address: { street: '', city: '', state: '', pincode: '' },
}

const EMPTY_PASSWORD = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

export default function StudentSettings() {
  const { updateUser } = useAuth()
  const toast = useToast()

  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(EMPTY_PROFILE)
  const [loading, setLoading] = useState(true)

  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState(null)
  const [profileFieldErrors, setProfileFieldErrors] = useState({})

  const [pwdForm, setPwdForm] = useState(EMPTY_PASSWORD)
  const [pwdSaving, setPwdSaving] = useState(false)
  const [pwdError, setPwdError] = useState(null)
  const [pwdFieldErrors, setPwdFieldErrors] = useState({})
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  })

  useEffect(() => {
    let cancelled = false
    getOwnProfile()
      .then(({ data }) => {
        if (cancelled) return
        const s = data.data
        setProfile(s)
        setForm({
          fullName: s.fullName ?? '',
          email: s.email ?? '',
          phone: s.phone ?? '',
          dateOfBirth: s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '',
          gender: s.gender ?? 'prefer_not_to_say',
          address: {
            street: s.address?.street ?? '',
            city: s.address?.city ?? '',
            state: s.address?.state ?? '',
            pincode: s.address?.pincode ?? '',
          },
        })
      })
      .catch((err) => {
        if (!cancelled) setProfileError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleProfileChange = (e) => {
    const { name, value } = e.target
    if (name.startsWith('address.')) {
      const key = name.split('.')[1]
      setForm((p) => ({ ...p, address: { ...p.address, [key]: value } }))
    } else {
      setForm((p) => ({ ...p, [name]: value }))
      if (profileFieldErrors[name]) {
        setProfileFieldErrors((p) => ({ ...p, [name]: undefined }))
      }
    }
  }

  const validateProfile = () => {
    const errors = {}
    const trimmedName = form.fullName.trim()
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.fullName = 'Full name must be between 2 and 100 characters'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address'
    }
    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      errors.phone = 'Enter a valid 10-digit phone number'
    }
    setProfileFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setProfileError(null)
    if (!validateProfile()) return

    setProfileSaving(true)
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        dateOfBirth: form.dateOfBirth ? form.dateOfBirth : null,
        address: {
          street: form.address.street.trim(),
          city: form.address.city.trim(),
          state: form.address.state.trim(),
          pincode: form.address.pincode.trim(),
        },
      }
      const { data } = await updateOwnProfile(payload)
      setProfile(data.data)
      updateUser(data.data)
      toast.success('Profile updated successfully')
    } catch (err) {
      setProfileError(err.message)
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePwdChange = (e) => {
    const { name, value } = e.target
    setPwdForm((p) => ({ ...p, [name]: value }))
    if (pwdFieldErrors[name]) {
      setPwdFieldErrors((p) => ({ ...p, [name]: undefined }))
    }
  }

  const validatePassword = () => {
    const errors = {}
    if (!pwdForm.currentPassword) {
      errors.currentPassword = 'Current password is required'
    }
    if (pwdForm.newPassword.length < 8 || pwdForm.newPassword.length > 72) {
      errors.newPassword = 'New password must be between 8 and 72 characters'
    } else if (pwdForm.newPassword === pwdForm.currentPassword) {
      errors.newPassword = 'New password must differ from current password'
    }
    if (pwdForm.confirmPassword !== pwdForm.newPassword) {
      errors.confirmPassword = 'Passwords do not match'
    }
    setPwdFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handlePasswordSave = async (e) => {
    e.preventDefault()
    setPwdError(null)
    if (!validatePassword()) return

    setPwdSaving(true)
    try {
      await changeOwnPassword(pwdForm)
      setPwdForm(EMPTY_PASSWORD)
      setShowPwd({ current: false, next: false, confirm: false })
      toast.success('Password updated successfully')
    } catch (err) {
      setPwdError(err.message)
    } finally {
      setPwdSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-56 gap-2.5">
        <Spinner size="lg" />
        <p className="text-sand-300 text-xs">Loading profile settings…</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-1.5 text-sand-300 hover:text-gold-300 text-xs font-medium transition-colors group"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          Back to My Dashboard
        </Link>
      </div>

      <PageHeader
        title="Profile & Security"
        subtitle="Update your personal information or change your account password."
      />

      {/* Account Summary Strip */}
      {profile && (
        <Card className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-800 to-forest-900 border border-gold-500/35 flex items-center justify-center text-gold-300 font-bold text-sm shrink-0">
              {profile.fullName?.[0]?.toUpperCase() ?? 'S'}
            </div>
            <div className="min-w-0">
              <p className="text-cream-50 text-[13px] font-bold truncate">{profile.fullName}</p>
              <p className="text-gold-300/90 text-[11px] font-mono truncate">
                {profile.studentId} · Joined {formatDate(profile.createdAt)}
              </p>
            </div>
          </div>
          <Badge status={profile.status} />
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Personal Information Form */}
        <Card className="lg:col-span-3">
          <div className="flex items-center gap-2 mb-3.5 pb-2.5 border-b border-sand-300/12">
            <UserIcon className="w-3.5 h-3.5 text-gold-400 shrink-0" />
            <h3 className="text-cream-50 font-bold text-[13px]">Personal Information</h3>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-3">
            <Alert
              type="error"
              message={profileError}
              onDismiss={() => setProfileError(null)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Full Name *"
                name="fullName"
                value={form.fullName}
                onChange={handleProfileChange}
                error={profileFieldErrors.fullName}
                required
              />
              <Input
                label="Phone *"
                name="phone"
                value={form.phone}
                onChange={handleProfileChange}
                error={profileFieldErrors.phone}
                pattern="[0-9]{10}"
                required
              />
              <Input
                label="Email *"
                name="email"
                type="email"
                value={form.email}
                onChange={handleProfileChange}
                error={profileFieldErrors.email}
                required
              />
              <Input
                label="Date of Birth"
                name="dateOfBirth"
                type="date"
                value={form.dateOfBirth}
                onChange={handleProfileChange}
              />
              <Select
                label="Gender"
                name="gender"
                value={form.gender}
                onChange={handleProfileChange}
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </Select>
            </div>

            <div className="border-t border-sand-300/12 pt-3">
              <p className="text-[10px] text-sand-300 uppercase tracking-widest font-semibold mb-2">
                Address
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Street"
                  name="address.street"
                  value={form.address.street}
                  onChange={handleProfileChange}
                />
                <Input
                  label="City"
                  name="address.city"
                  value={form.address.city}
                  onChange={handleProfileChange}
                />
                <Input
                  label="State"
                  name="address.state"
                  value={form.address.state}
                  onChange={handleProfileChange}
                />
                <Input
                  label="Pincode"
                  name="address.pincode"
                  value={form.address.pincode}
                  onChange={handleProfileChange}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-sand-300/12">
              <Button type="submit" variant="primary" loading={profileSaving}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Change Password Form */}
        <Card className="lg:col-span-2 h-fit">
          <div className="flex items-center gap-2 mb-3.5 pb-2.5 border-b border-sand-300/12">
            <ShieldIcon className="w-3.5 h-3.5 text-gold-400 shrink-0" />
            <h3 className="text-cream-50 font-bold text-[13px]">Change Password</h3>
          </div>

          <form onSubmit={handlePasswordSave} className="space-y-3">
            <Alert type="error" message={pwdError} onDismiss={() => setPwdError(null)} />

            <Input
              label="Current Password *"
              name="currentPassword"
              type={showPwd.current ? 'text' : 'password'}
              autoComplete="current-password"
              value={pwdForm.currentPassword}
              onChange={handlePwdChange}
              error={pwdFieldErrors.currentPassword}
              placeholder="Enter current password"
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => ({ ...p, current: !p.current }))}
                  className="text-sand-300 hover:text-gold-300 transition-colors p-1 rounded-md cursor-pointer"
                  aria-label={showPwd.current ? 'Hide current password' : 'Show current password'}
                >
                  {showPwd.current ? <EyeOffIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
                </button>
              }
            />

            <Input
              label="New Password *"
              name="newPassword"
              type={showPwd.next ? 'text' : 'password'}
              autoComplete="new-password"
              value={pwdForm.newPassword}
              onChange={handlePwdChange}
              error={pwdFieldErrors.newPassword}
              placeholder="Min. 8 characters"
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
                  className="text-sand-300 hover:text-gold-300 transition-colors p-1 rounded-md cursor-pointer"
                  aria-label={showPwd.next ? 'Hide new password' : 'Show new password'}
                >
                  {showPwd.next ? <EyeOffIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
                </button>
              }
            />

            <Input
              label="Confirm Password *"
              name="confirmPassword"
              type={showPwd.confirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={pwdForm.confirmPassword}
              onChange={handlePwdChange}
              error={pwdFieldErrors.confirmPassword}
              placeholder="Re-enter new password"
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => ({ ...p, confirm: !p.confirm }))}
                  className="text-sand-300 hover:text-gold-300 transition-colors p-1 rounded-md cursor-pointer"
                  aria-label={showPwd.confirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showPwd.confirm ? <EyeOffIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
                </button>
              }
            />

            <p className="text-sand-400 text-[11px] leading-relaxed">
              Use at least 8 characters. Updating your password signs out older sessions on other devices.
            </p>

            <div className="pt-2 border-t border-sand-300/12">
              <Button type="submit" variant="outline" loading={pwdSaving} className="w-full">
                Update Password
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
