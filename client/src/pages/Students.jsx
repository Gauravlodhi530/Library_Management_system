import { useState, useEffect, useCallback, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getStudents,
  createStudent,
  updateStudent,
  updateStudentStatus,
  archiveStudent,
} from '../services/studentService'
import { useDebounce } from '../hooks/useDebounce'
import { useToast } from '../hooks/useToast'
import { formatDate } from '../utils/format'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import Alert from '../components/ui/Alert'
import Spinner from '../components/ui/Spinner'
import Pagination from '../components/ui/Pagination'
import PageHeader from '../components/ui/PageHeader'
import FilterPills from '../components/ui/FilterPills'
import EmptyState from '../components/ui/EmptyState'
import { SearchIcon, PlusIcon, EditIcon, EyeIcon, EyeOffIcon, TrashIcon, StudentsIcon } from '../components/ui/Icons'

const EMPTY_FORM = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
  dateOfBirth: '',
  gender: 'prefer_not_to_say',
  address: { street: '', city: '', state: '', pincode: '' },
}

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

// ── Table row ─────────────────────────────────────────────
const StudentRow = memo(function StudentRow({
  s,
  onView,
  onEdit,
  onToggle,
  onDelete,
  togglingId,
  idx,
}) {
  return (
    <tr className={`table-row-hover border-b border-sand-300/10 ${idx % 2 === 1 ? 'bg-forest-900/25' : ''}`}>
      <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 font-mono text-[11px] text-sand-300 whitespace-nowrap">{s.studentId}</td>
      <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
        <button
          type="button"
          onClick={() => onView(s._id)}
          className="text-cream-50 text-[13px] font-semibold hover:text-gold-300 transition-colors text-left cursor-pointer"
        >
          {s.fullName}
        </button>
        <div className="flex flex-wrap items-center gap-x-2 text-sand-300 text-[11px] mt-0.5">
          {s.email && <span className="truncate max-w-[170px]">{s.email}</span>}
          <span className="md:hidden font-mono">{s.phone}</span>
        </div>
      </td>
      <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-cream-200 text-xs sm:text-[13px] font-mono hidden md:table-cell whitespace-nowrap">
        {s.phone}
      </td>
      <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-sand-300 text-xs sm:text-[13px] hidden lg:table-cell whitespace-nowrap tabular-nums">
        {formatDate(s.createdAt)}
      </td>
      <td className="px-2.5 py-2 sm:px-4 sm:py-2.5"><Badge status={s.status} /></td>
      <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
        <div className="flex items-center justify-end gap-1 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => onView(s._id)} title="View profile" aria-label={`View ${s.fullName}`}>
            <EyeIcon className="w-3 h-3" />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onEdit(s)} title="Edit student" aria-label={`Edit ${s.fullName}`}>
            <EditIcon className="w-3 h-3" />
          </Button>
          <Button
            variant={s.status === 'active' ? 'danger' : 'outline'}
            size="sm"
            loading={togglingId === s._id}
            onClick={() => onToggle(s)}
            title={s.status === 'active' ? 'Deactivate student' : 'Activate student'}
          >
            {s.status === 'active' ? 'Deactivate' : 'Activate'}
          </Button>
          <Button variant="danger" size="sm" onClick={() => onDelete(s)} title="Archive student" aria-label={`Archive ${s.fullName}`}>
            <TrashIcon className="w-3 h-3" />
          </Button>
        </div>
      </td>
    </tr>
  )
})

// ── Main page ─────────────────────────────────────────────
export default function Students() {
  const navigate = useNavigate()
  const toast = useToast()

  const [students, setStudents] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)

  const [togglingId, setTogglingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const triggerReload = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    let cancelled = false
    getStudents({ search: debouncedSearch, status: statusFilter, page, limit: 10 })
      .then(({ data }) => {
        if (cancelled) return
        setStudents(data.data ?? [])
        setPagination(data.pagination ?? null)
        setLoadError(null)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedSearch, statusFilter, page, reloadKey])

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(1)
    setLoading(true)
  }

  const handleStatusChange = (val) => {
    setStatusFilter(val)
    setPage(1)
    setLoading(true)
  }

  const handlePageChange = (nextPage) => {
    setPage(nextPage)
    setLoading(true)
  }

  const openCreate = () => {
    setEditTarget(null)
    setForm(EMPTY_FORM)
    setShowPassword(false)
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (student) => {
    setEditTarget(student)
    setForm({
      fullName: student.fullName ?? '',
      email: student.email ?? '',
      password: '',
      phone: student.phone ?? '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      gender: student.gender ?? 'prefer_not_to_say',
      address: { ...EMPTY_FORM.address, ...student.address },
    })
    setShowPassword(false)
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target
    if (name.startsWith('address.')) {
      const key = name.split('.')[1]
      setForm((p) => ({ ...p, address: { ...p.address, [key]: value } }))
    } else {
      setForm((p) => ({ ...p, [name]: value }))
      if (fieldErrors[name]) {
        setFieldErrors((p) => ({ ...p, [name]: undefined }))
      }
    }
  }

  const validateForm = () => {
    const errors = {}
    const trimmedName = form.fullName.trim()
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.fullName = 'Full name must be between 2 and 100 characters'
    }
    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      errors.phone = 'Enter a valid 10-digit phone number'
    }
    const trimmedEmail = form.email.trim()
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address'
    }
    if (form.password) {
      if (form.password.length < 8 || form.password.length > 72) {
        errors.password = 'Password must be between 8 and 72 characters'
      }
      if (!trimmedEmail) {
        errors.email = 'Email is required when setting a login password'
      }
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setFormError(null)
    if (!validateForm()) return

    setSaving(true)
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        gender: form.gender,
        address: form.address,
        ...(form.dateOfBirth ? { dateOfBirth: form.dateOfBirth } : {}),
        ...(form.password ? { password: form.password } : {}),
      }

      if (editTarget) {
        await updateStudent(editTarget._id, payload)
        toast.success('Student updated successfully')
      } else {
        await createStudent(payload)
        toast.success('Student registered successfully')
      }
      setModalOpen(false)
      setLoading(true)
      triggerReload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (student) => {
    const next = student.status === 'active' ? 'inactive' : 'active'
    setTogglingId(student._id)
    try {
      await updateStudentStatus(student._id, next)
      toast.success(`${student.fullName} marked ${next}`)
      setLoading(true)
      triggerReload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setTogglingId(null)
    }
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await archiveStudent(deleteTarget._id)
      toast.success(`${deleteTarget.fullName} archived`)
      setDeleteTarget(null)
      setLoading(true)
      triggerReload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-fade-in">
      <PageHeader
        title="Students"
        subtitle="Manage registered members, profiles, and active account status."
        action={
          <Button variant="primary" onClick={openCreate}>
            <PlusIcon className="w-3.5 h-3.5" />
            Add Student
          </Button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search name, student ID, phone, email…"
            value={search}
            onChange={handleSearchChange}
            icon={SearchIcon}
            aria-label="Search students"
          />
        </div>
        <FilterPills options={STATUS_OPTIONS} value={statusFilter} onChange={handleStatusChange} />
      </div>

      {loadError && (
        <Alert
          type="error"
          message={loadError}
          onDismiss={() => setLoadError(null)}
        />
      )}

      {/* Table card */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center h-44 gap-2.5">
            <Spinner size="lg" />
            <p className="text-sand-300 text-xs">Loading students…</p>
          </div>
        ) : students.length === 0 ? (
          <EmptyState
            Icon={StudentsIcon}
            title="No students found"
            description={
              search || statusFilter
                ? 'No records match your current search or filter.'
                : 'Register your first student to begin assigning memberships.'
            }
            actionLabel={search || statusFilter ? 'Clear filters' : 'Register Student'}
            onAction={() => {
              if (search || statusFilter) {
                setSearch('')
                setStatusFilter('')
                setPage(1)
                setLoading(true)
              } else {
                openCreate()
              }
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-sand-300/12 bg-forest-900/55">
                  {['Student ID', 'Name', 'Phone', 'Joined', 'Status', 'Actions'].map((h, i) => (
                    <th
                      key={h}
                      className={`text-left text-sand-300 font-semibold px-2.5 py-2.5 sm:px-4 sm:py-2.5 uppercase text-[10px] tracking-wider
                        ${i === 2 ? 'hidden md:table-cell' : ''}
                        ${i === 3 ? 'hidden lg:table-cell' : ''}
                        ${i === 5 ? 'text-right' : ''}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <StudentRow
                    key={s._id}
                    s={s}
                    idx={i}
                    togglingId={togglingId}
                    onView={(id) => navigate(`/students/${id}`)}
                    onEdit={openEdit}
                    onToggle={toggleStatus}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-2.5 border-t border-sand-300/12 bg-forest-900/30">
            <Pagination pagination={pagination} onPageChange={handlePageChange} />
          </div>
        )}
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Edit Student' : 'Register Student'}
        subtitle={editTarget ? `Updating record for ${editTarget.studentId}` : 'Create a new student profile'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3">
          <Alert type="error" message={formError} onDismiss={() => setFormError(null)} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name *"
              name="fullName"
              value={form.fullName}
              onChange={handleFormChange}
              error={fieldErrors.fullName}
              placeholder="e.g. Aarav Sharma"
              required
            />
            <Input
              label="Phone *"
              name="phone"
              value={form.phone}
              onChange={handleFormChange}
              error={fieldErrors.phone}
              pattern="[0-9]{10}"
              placeholder="10-digit mobile number"
              required
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleFormChange}
              error={fieldErrors.email}
              placeholder="student@example.com"
            />
            <Input
              label={editTarget ? 'New Password (Optional)' : 'Login Password'}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={handleFormChange}
              error={fieldErrors.password}
              placeholder={editTarget ? 'Leave blank to keep current' : 'Min. 8 characters (for login)'}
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
            <Input
              label="Date of Birth"
              name="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={handleFormChange}
            />
            <Select label="Gender" name="gender" value={form.gender} onChange={handleFormChange}>
              <option value="prefer_not_to_say">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </div>

          <div className="border-t border-sand-300/15 pt-3">
            <p className="text-[10px] text-sand-300 uppercase tracking-widest font-semibold mb-2">
              Address (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Street" name="address.street" value={form.address.street} onChange={handleFormChange} />
              <Input label="City" name="address.city" value={form.address.city} onChange={handleFormChange} />
              <Input label="State" name="address.state" value={form.address.state} onChange={handleFormChange} />
              <Input label="Pincode" name="address.pincode" value={form.address.pincode} onChange={handleFormChange} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2.5 border-t border-sand-300/15">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editTarget ? 'Save Changes' : 'Register Student'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Archive Confirm Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Archive Student"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sand-200 text-xs sm:text-[13px] leading-relaxed">
            Archive{' '}
            <span className="text-cream-50 font-semibold">{deleteTarget?.fullName}</span>?
            Their membership and payment history will remain preserved for financial auditing.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              <TrashIcon className="w-3 h-3" />
              Archive Student
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
