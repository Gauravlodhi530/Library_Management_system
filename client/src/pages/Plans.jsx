import { useState, useEffect, useCallback, memo } from 'react'
import {
  getPlans,
  createPlan,
  updatePlan,
  updatePlanStatus,
} from '../services/planService'
import { useToast } from '../hooks/useToast'
import { formatINR, formatDate, rupeesToPaise, paiseToRupees } from '../utils/format'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Alert from '../components/ui/Alert'
import Spinner from '../components/ui/Spinner'
import Badge from '../components/ui/Badge'
import PageHeader from '../components/ui/PageHeader'
import FilterPills from '../components/ui/FilterPills'
import EmptyState from '../components/ui/EmptyState'
import { PlusIcon, EditIcon, PlansIcon, CalendarIcon } from '../components/ui/Icons'

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

// ── Plan card ─────────────────────────────────────────────
const PlanCard = memo(function PlanCard({ plan, onEdit, onToggle, togglingId }) {
  return (
    <Card
      hover
      className="flex flex-col gap-0 p-0 overflow-hidden group"
    >
      <div
        className={`h-1 w-full ${
          plan.isActive
            ? 'bg-gradient-to-r from-gold-600 via-gold-400 to-gold-300'
            : 'bg-forest-700'
        }`}
      />

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex-1 min-w-0">
            <h3 className="text-cream-50 font-bold text-sm truncate group-hover:text-gold-300 transition-colors">
              {plan.name}
            </h3>
            {plan.description ? (
              <p className="text-sand-300 text-[11px] mt-1 leading-relaxed line-clamp-2">
                {plan.description}
              </p>
            ) : (
              <p className="text-sand-400 text-[11px] mt-1 italic">No description provided</p>
            )}
          </div>
          <Badge
            status={plan.isActive ? 'active' : 'inactive'}
            label={plan.isActive ? 'Active' : 'Inactive'}
          />
        </div>

        <div className="flex items-baseline gap-1 py-0.5">
          <span className="text-gold-300 text-2xl font-bold leading-none tabular-nums">
            {formatINR(plan.feePaise)}
          </span>
          <span className="text-sand-400 text-[11px] font-medium">/ month</span>
        </div>

        <div className="flex items-center gap-1.5 text-sand-200 text-[11px]">
          <CalendarIcon className="w-3 h-3 text-gold-400/80 shrink-0" />
          <span>
            {plan.durationMonths} month{plan.durationMonths !== 1 ? 's' : ''} validity
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-sand-300/12 mt-auto">
          <span className="text-sand-400 text-[11px] tabular-nums">
            Created {formatDate(plan.createdAt)}
          </span>
          <div className="flex gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => onEdit(plan)}>
              <EditIcon className="w-3 h-3" />
              Edit
            </Button>
            <Button
              variant={plan.isActive ? 'danger' : 'outline'}
              size="sm"
              loading={togglingId === plan._id}
              onClick={() => onToggle(plan)}
            >
              {plan.isActive ? 'Disable' : 'Enable'}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
})

// ── Main page ─────────────────────────────────────────────
export default function Plans() {
  const toast = useToast()

  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', feePaise: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)
  const [togglingId, setTogglingId] = useState(null)

  const triggerReload = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    let cancelled = false
    getPlans(statusFilter ? { status: statusFilter } : {})
      .then(({ data }) => {
        if (cancelled) return
        setPlans(data.data ?? [])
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
  }, [statusFilter, reloadKey])

  const handleStatusChange = (val) => {
    setStatusFilter(val)
    setLoading(true)
  }

  const openCreate = () => {
    setEditTarget(null)
    setForm({ name: '', description: '', feePaise: '' })
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (plan) => {
    setEditTarget(plan)
    setForm({
      name: plan.name,
      description: plan.description ?? '',
      feePaise: paiseToRupees(plan.feePaise),
    })
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  const validateForm = () => {
    const errors = {}
    const name = form.name.trim()
    if (name.length < 2 || name.length > 60) {
      errors.name = 'Plan name must be between 2 and 60 characters'
    }
    if (form.description.trim().length > 300) {
      errors.description = 'Description must be 300 characters or fewer'
    }
    const paise = rupeesToPaise(form.feePaise)
    if (!Number.isFinite(paise) || paise <= 0 || paise > 100000000) {
      errors.feePaise = 'Enter a valid fee between ₹0.01 and ₹10,00,000'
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
        name: form.name.trim(),
        description: form.description.trim(),
        feePaise: rupeesToPaise(form.feePaise),
      }
      if (editTarget) {
        await updatePlan(editTarget._id, payload)
        toast.success('Plan updated successfully')
      } else {
        await createPlan(payload)
        toast.success('Plan created successfully')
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

  const toggleStatus = async (plan) => {
    setTogglingId(plan._id)
    try {
      await updatePlanStatus(plan._id, !plan.isActive)
      toast.success(`Plan "${plan.name}" ${plan.isActive ? 'disabled' : 'enabled'}`)
      setLoading(true)
      triggerReload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      <PageHeader
        title="Membership Plans"
        subtitle="Configure monthly pricing tiers available for student assignment."
        action={
          <Button variant="primary" onClick={openCreate}>
            <PlusIcon className="w-3.5 h-3.5" />
            New Plan
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2.5 items-center justify-between">
        <FilterPills options={STATUS_OPTIONS} value={statusFilter} onChange={handleStatusChange} />
      </div>

      {loadError && (
        <Alert type="error" message={loadError} onDismiss={() => setLoadError(null)} />
      )}

      {loading ? (
        <div className="flex flex-col justify-center items-center h-44 gap-2.5">
          <Spinner size="lg" />
          <p className="text-sand-300 text-xs">Loading plans…</p>
        </div>
      ) : plans.length === 0 ? (
        <Card>
          <EmptyState
            Icon={PlansIcon}
            title="No plans found"
            description={
              statusFilter
                ? 'No plans match the selected filter.'
                : 'Create your first monthly membership plan to get started.'
            }
            actionLabel={statusFilter ? 'Show all plans' : 'Create Plan'}
            onAction={() => (statusFilter ? handleStatusChange('') : openCreate())}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {plans.map((plan) => (
            <PlanCard
              key={plan._id}
              plan={plan}
              togglingId={togglingId}
              onEdit={openEdit}
              onToggle={toggleStatus}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Edit Plan' : 'Create Plan'}
        subtitle={editTarget ? `Editing "${editTarget.name}"` : 'Define a new monthly library tier'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <Alert type="error" message={formError} onDismiss={() => setFormError(null)} />

          <Input
            label="Plan Name *"
            name="name"
            value={form.name}
            onChange={(e) => {
              setForm((p) => ({ ...p, name: e.target.value }))
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }))
            }}
            error={fieldErrors.name}
            placeholder="e.g. Monthly Standard"
            required
          />
          <Input
            label="Description"
            name="description"
            value={form.description}
            onChange={(e) => {
              setForm((p) => ({ ...p, description: e.target.value }))
              if (fieldErrors.description) setFieldErrors((p) => ({ ...p, description: undefined }))
            }}
            error={fieldErrors.description}
            placeholder="Brief description of seat access & hours"
          />
          <Input
            label="Fee (₹) *"
            name="feePaise"
            type="number"
            step="0.01"
            min="1"
            placeholder="e.g. 500"
            value={form.feePaise}
            onChange={(e) => {
              setForm((p) => ({ ...p, feePaise: e.target.value }))
              if (fieldErrors.feePaise) setFieldErrors((p) => ({ ...p, feePaise: undefined }))
            }}
            error={fieldErrors.feePaise}
            required
          />
          <p className="text-sand-300 text-[11px] flex items-center gap-1.5 bg-forest-900/60 border border-sand-300/12 rounded-lg px-3 py-2">
            <CalendarIcon className="w-3 h-3 text-gold-400 shrink-0" />
            Validity duration is fixed at 1 month per cycle.
          </p>

          <div className="flex justify-end gap-2 pt-2.5 border-t border-sand-300/15">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editTarget ? 'Save Changes' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
