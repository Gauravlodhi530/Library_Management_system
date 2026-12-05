import { useState, useEffect, useCallback, memo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getStudentById, updateStudent, updateStudentStatus } from '../services/studentService'
import { getStudentMembershipHistory } from '../services/membershipService'
import { getPayments } from '../services/paymentService'
import { useToast } from '../hooks/useToast'
import { formatDate, formatINR } from '../utils/format'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Alert from '../components/ui/Alert'
import EmptyState from '../components/ui/EmptyState'
import {
  ArrowLeftIcon,
  CalendarIcon,
  MembershipIcon,
  PaymentsIcon,
  PhoneIcon,
  MailIcon,
  MapPinIcon,
  EditIcon,
} from '../components/ui/Icons'

const InfoRow = memo(function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 border-b border-sand-300/10 last:border-0">
      <span className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold">{label}</span>
      <span className="text-cream-100 text-[13px] font-medium capitalize">{value || '—'}</span>
    </div>
  )
})

export default function StudentProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [student, setStudent] = useState(null)
  const [memberships, setMemberships] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: 'prefer_not_to_say',
    address: { street: '', city: '', state: '', pincode: '' },
  })

  const loadProfile = useCallback(async () => {
    const [sRes, mRes, pRes] = await Promise.all([
      getStudentById(id),
      getStudentMembershipHistory(id),
      getPayments({ studentId: id, limit: 20 }),
    ])
    return {
      student: sRes.data.data,
      memberships: mRes.data.data ?? [],
      payments: pRes.data.data ?? [],
    }
  }, [id])

  useEffect(() => {
    let cancelled = false
    loadProfile()
      .then((res) => {
        if (cancelled) return
        setStudent(res.student)
        setMemberships(res.memberships)
        setPayments(res.payments)
      })
      .catch((err) => {
        if (cancelled) return
        toast.error(err.message || 'Student not found')
        navigate('/students')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [loadProfile, navigate, toast])

  const openEdit = () => {
    if (!student) return
    setForm({
      fullName: student.fullName ?? '',
      email: student.email ?? '',
      phone: student.phone ?? '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      gender: student.gender ?? 'prefer_not_to_say',
      address: {
        street: student.address?.street ?? '',
        city: student.address?.city ?? '',
        state: student.address?.state ?? '',
        pincode: student.address?.pincode ?? '',
      },
    })
    setFormError(null)
    setEditOpen(true)
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target
    if (name.startsWith('address.')) {
      const key = name.split('.')[1]
      setForm((p) => ({ ...p, address: { ...p.address, [key]: value } }))
    } else {
      setForm((p) => ({ ...p, [name]: value }))
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        gender: form.gender,
        address: form.address,
        ...(form.dateOfBirth ? { dateOfBirth: form.dateOfBirth } : {}),
      }
      const { data } = await updateStudent(student._id, payload)
      setStudent(data.data)
      setEditOpen(false)
      toast.success('Profile updated successfully')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async () => {
    if (!student) return
    const next = student.status === 'active' ? 'inactive' : 'active'
    setToggling(true)
    try {
      const { data } = await updateStudentStatus(student._id, next)
      setStudent(data.data)
      toast.success(`Student marked ${next}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setToggling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-56 gap-2.5">
        <Spinner size="lg" />
        <p className="text-sand-300 text-xs">Loading profile…</p>
      </div>
    )
  }

  if (!student) return null

  const activeMembership = memberships.find(
    (m) => m.status === 'active' || m.status === 'scheduled'
  )
  const initial = student.fullName?.[0]?.toUpperCase() ?? '?'
  const hasAddress = Boolean(
    student.address?.street ||
      student.address?.city ||
      student.address?.state ||
      student.address?.pincode
  )

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      {/* Back */}
      <button
        type="button"
        onClick={() => navigate('/students')}
        className="flex items-center gap-1.5 text-sand-300 hover:text-gold-300 text-xs font-medium transition-colors group cursor-pointer"
      >
        <ArrowLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
        Back to Students
      </button>

      {/* Hero card */}
      <Card elevated className="flex flex-col md:flex-row items-start md:items-center gap-4">
        <div className="shrink-0">
          <div className="w-15 h-15 rounded-xl bg-gradient-to-br from-emerald-800 to-forest-900
            flex items-center justify-center text-gold-300 text-2xl font-bold
            border border-gold-500/35">
            {initial}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-0.5">
            <h1 className="text-cream-50 text-lg sm:text-xl font-bold tracking-tight">
              {student.fullName}
            </h1>
            <Badge status={student.status} />
          </div>
          <p className="text-gold-300/90 text-[11px] sm:text-xs font-mono">{student.studentId}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            {student.phone && (
              <span className="text-cream-200 text-xs sm:text-[13px] flex items-center gap-1 font-mono">
                <PhoneIcon className="w-3 h-3 text-gold-400 shrink-0" />
                {student.phone}
              </span>
            )}
            {student.email && (
              <span className="text-cream-200 text-xs sm:text-[13px] flex items-center gap-1 min-w-0">
                <MailIcon className="w-3 h-3 text-gold-400 shrink-0" />
                <span className="truncate">{student.email}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 shrink-0 w-full md:w-auto mt-1 md:mt-0">
          <Button variant="secondary" size="sm" onClick={openEdit}>
            <EditIcon className="w-3 h-3" />
            Edit
          </Button>
          <Button
            variant={student.status === 'active' ? 'danger' : 'outline'}
            size="sm"
            loading={toggling}
            onClick={handleToggleStatus}
          >
            {student.status === 'active' ? 'Deactivate' : 'Activate'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={student.status !== 'active'}
            title={student.status !== 'active' ? 'Activate student before assigning a membership' : ''}
            onClick={() => navigate('/memberships', { state: { assignStudentId: student._id } })}
          >
            <MembershipIcon className="w-3 h-3" />
            Assign Membership
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Personal details */}
        <Card className="lg:col-span-1 h-fit">
          <h2 className="text-cream-50 font-bold text-[13px] gold-accent-left mb-3">Personal Details</h2>
          <InfoRow label="Date of Birth" value={formatDate(student.dateOfBirth)} />
          <InfoRow label="Gender" value={student.gender?.replace(/_/g, ' ')} />
          <InfoRow label="Joined" value={formatDate(student.createdAt)} />

          <div className="mt-3 pt-2.5 border-t border-sand-300/12">
            <p className="text-sand-300 text-[10px] uppercase tracking-widest font-semibold mb-1.5 flex items-center gap-1">
              <MapPinIcon className="w-3 h-3 text-gold-400" />
              Address
            </p>
            {hasAddress ? (
              <>
                <InfoRow label="Street" value={student.address.street} />
                <InfoRow label="City" value={student.address.city} />
                <InfoRow label="State" value={student.address.state} />
                <InfoRow label="Pincode" value={student.address.pincode} />
              </>
            ) : (
              <p className="text-sand-400 text-[11px] py-1.5">No address on file</p>
            )}
          </div>
        </Card>

        {/* Membership + history */}
        <div className="lg:col-span-2 space-y-4">
          {/* Active membership */}
          <Card>
            <h2 className="text-cream-50 font-bold text-[13px] gold-accent-left mb-3">Current Membership</h2>
            {activeMembership ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Plan', activeMembership.planSnapshot?.name],
                  ['Status', <Badge key="ms" status={activeMembership.status} />],
                  ['Start', formatDate(activeMembership.startDate)],
                  ['Expires', formatDate(activeMembership.expiresAt)],
                ].map(([label, value]) => (
                  <div key={label} className="p-3 rounded-lg bg-forest-900/60 border border-sand-300/12">
                    <p className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold mb-1">
                      {label}
                    </p>
                    <div className="text-cream-50 text-[13px] font-semibold tabular-nums">{value}</div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                Icon={MembershipIcon}
                title="No active membership"
                description="Assign a plan to grant this student library access."
                className="py-6"
              />
            )}
          </Card>

          {/* Membership history */}
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-sand-300/12 flex items-center justify-between">
              <h2 className="text-cream-50 font-bold text-[13px] gold-accent-left">Membership History</h2>
              <span className="text-sand-200 text-[11px] bg-forest-900/70 px-2 py-0.5 rounded-full border border-sand-300/15 tabular-nums">
                {memberships.length} records
              </span>
            </div>
            {memberships.length === 0 ? (
              <EmptyState Icon={MembershipIcon} title="No membership records" className="py-8" />
            ) : (
              <div className="divide-y divide-sand-300/10">
                {memberships.map((m) => (
                  <div key={m._id} className="flex items-center justify-between gap-3 px-4 py-2.5 table-row-hover">
                    <div className="min-w-0">
                      <p className="text-cream-100 text-[13px] font-semibold truncate">{m.planSnapshot?.name}</p>
                      <p className="text-sand-300 text-[11px] mt-0.5 flex items-center gap-1 tabular-nums">
                        <CalendarIcon className="w-3 h-3 text-gold-400/80 shrink-0" />
                        {m.startDate ? `${formatDate(m.startDate)} – ${formatDate(m.expiresAt)}` : 'Awaiting activation'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge status={m.status} />
                      <p className="text-gold-300 text-[11px] font-bold mt-0.5 tabular-nums">{formatINR(m.amountPaise)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Payment history */}
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-sand-300/12 flex items-center justify-between">
              <h2 className="text-cream-50 font-bold text-[13px] gold-accent-left">Payment History</h2>
              <span className="text-sand-200 text-[11px] bg-forest-900/70 px-2 py-0.5 rounded-full border border-sand-300/15 tabular-nums">
                {payments.length} records
              </span>
            </div>
            {payments.length === 0 ? (
              <EmptyState Icon={PaymentsIcon} title="No payment records" className="py-8" />
            ) : (
              <div className="divide-y divide-sand-300/10">
                {payments.map((p) => (
                  <div key={p._id} className="flex items-center justify-between gap-3 px-4 py-2.5 table-row-hover">
                    <div className="min-w-0">
                      <p className="text-cream-50 text-[13px] font-bold tabular-nums">{formatINR(p.amountPaise)}</p>
                      <p className="text-sand-300 text-[11px] mt-0.5 tabular-nums">
                        {formatDate(p.createdAt)} · {p.method?.replace(/_/g, ' ')}
                        {p.receiptNumber ? ` · ${p.receiptNumber}` : ''}
                      </p>
                    </div>
                    <Badge status={p.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Student Profile"
        subtitle={student.studentId}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3">
          <Alert type="error" message={formError} onDismiss={() => setFormError(null)} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Full Name *" name="fullName" value={form.fullName} onChange={handleFormChange} required />
            <Input
              label="Phone *"
              name="phone"
              value={form.phone}
              onChange={handleFormChange}
              pattern="[0-9]{10}"
              required
            />
            <Input label="Email" name="email" type="email" value={form.email} onChange={handleFormChange} />
            <Input label="Date of Birth" name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleFormChange} />
            <Select label="Gender" name="gender" value={form.gender} onChange={handleFormChange}>
              <option value="prefer_not_to_say">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </div>

          <div className="border-t border-sand-300/15 pt-3">
            <p className="text-[10px] text-sand-300 uppercase tracking-widest font-semibold mb-2">Address</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Street" name="address.street" value={form.address.street} onChange={handleFormChange} />
              <Input label="City" name="address.city" value={form.address.city} onChange={handleFormChange} />
              <Input label="State" name="address.state" value={form.address.state} onChange={handleFormChange} />
              <Input label="Pincode" name="address.pincode" value={form.address.pincode} onChange={handleFormChange} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2.5 border-t border-sand-300/15">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
