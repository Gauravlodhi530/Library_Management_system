import { useState, useEffect, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  getMemberships,
  createMembership,
  activateMembership,
  deleteMembership,
} from '../services/membershipService'
import { createOnlineOrder, verifyOnlinePayment } from '../services/paymentService'
import { getStudents } from '../services/studentService'
import { getPlans } from '../services/planService'
import { useToast } from '../hooks/useToast'
import { formatDate, formatINR } from '../utils/format'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Select from '../components/ui/Select'
import Input from '../components/ui/Input'
import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import Alert from '../components/ui/Alert'
import Spinner from '../components/ui/Spinner'
import Pagination from '../components/ui/Pagination'
import PageHeader from '../components/ui/PageHeader'
import FilterPills from '../components/ui/FilterPills'
import EmptyState from '../components/ui/EmptyState'
import { PlusIcon, MembershipIcon, TrashIcon, LinkIcon } from '../components/ui/Icons'

const STATUS_OPTIONS = ['', 'pending', 'active', 'scheduled', 'expired', 'cancelled']

export default function Memberships() {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()

  const [memberships, setMemberships] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const initialStudentId = location.state?.assignStudentId ?? ''

  // Create modal
  const [createOpen, setCreateOpen] = useState(Boolean(initialStudentId))
  const [loadingOptions, setLoadingOptions] = useState(Boolean(initialStudentId))
  const [students, setStudents] = useState([])
  const [plans, setPlans] = useState([])
  const [createForm, setCreateForm] = useState({ studentId: initialStudentId, planId: '' })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState(null)

  // Activate modal
  const [activateTarget, setActivateTarget] = useState(null)
  const [activateForm, setActivateForm] = useState({ paymentMode: 'cash', paymentReference: '' })
  const [activating, setActivating] = useState(false)
  const [activateError, setActivateError] = useState(null)

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Razorpay online payment
  const [payingOnlineId, setPayingOnlineId] = useState(null)

  const triggerReload = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    let cancelled = false
    getMemberships({ status: statusFilter || undefined, page, limit: 10 })
      .then(({ data }) => {
        if (cancelled) return
        setMemberships(data.data ?? [])
        setPagination(data.pagination ?? null)
        setLoadError(null)
      })
      .catch((err) => { if (!cancelled) setLoadError(err.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [statusFilter, page, reloadKey])

  const openCreate = useCallback(async (preselectedStudentId = '') => {
    setCreateError(null)
    setCreateForm({ studentId: preselectedStudentId || '', planId: '' })
    setCreateOpen(true)
    setLoadingOptions(true)
    try {
      const [sRes, pRes] = await Promise.all([
        getStudents({ status: 'active', limit: 100 }),
        getPlans({ status: 'active' }),
      ])
      setStudents(sRes.data.data ?? [])
      setPlans(pRes.data.data ?? [])
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setLoadingOptions(false)
    }
  }, [])

  useEffect(() => {
    if (!location.state?.assignStudentId) return
    let cancelled = false
    navigate(location.pathname, { replace: true, state: null })
    Promise.all([
      getStudents({ status: 'active', limit: 100 }),
      getPlans({ status: 'active' }),
    ])
      .then(([sRes, pRes]) => {
        if (cancelled) return
        setStudents(sRes.data.data ?? [])
        setPlans(pRes.data.data ?? [])
      })
      .catch((err) => { if (!cancelled) setCreateError(err.message) })
      .finally(() => { if (!cancelled) setLoadingOptions(false) })
    return () => { cancelled = true }
  }, [location.state, location.pathname, navigate])

  const handleStatusChange = (val) => { setStatusFilter(val); setPage(1); setLoading(true) }
  const handlePageChange = (nextPage) => { setPage(nextPage); setLoading(true) }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreateError(null)
    setCreating(true)
    try {
      await createMembership(createForm)
      toast.success('Pending membership created.')
      setCreateOpen(false)
      setLoading(true)
      triggerReload()
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setCreating(false)
    }
  }

  const openActivate = (membership) => {
    setActivateTarget(membership)
    setActivateForm({ paymentMode: 'cash', paymentReference: '' })
    setActivateError(null)
  }

  const handleActivate = async (e) => {
    e.preventDefault()
    setActivateError(null)
    setActivating(true)
    try {
      const { data } = await activateMembership(activateTarget._id, {
        paymentMode: activateForm.paymentMode,
        paymentReference: activateForm.paymentReference.trim() || undefined,
      })
      toast.success(data.message || 'Membership activated')
      setActivateTarget(null)
      setLoading(true)
      triggerReload()
    } catch (err) {
      setActivateError(err.message)
    } finally {
      setActivating(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteMembership(deleteTarget._id)
      toast.success('Membership cancelled successfully')
      setDeleteTarget(null)
      setLoading(true)
      triggerReload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  // Open Razorpay checkout for a pending membership
  const handleSendOnlinePayment = async (membership) => {
    setPayingOnlineId(membership._id)
    try {
      const { data } = await createOnlineOrder({ membershipId: membership._id })
      const { orderId, amount, currency, keyId, paymentId } = data.data

      const options = {
        key: keyId,
        amount,
        currency,
        name: 'LibraryMS',
        description: `Membership: ${membership.planSnapshot?.name}`,
        order_id: orderId,
        handler: async (response) => {
          try {
            const verifyRes = await verifyOnlinePayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            toast.success(verifyRes.data.message || 'Online payment verified!')
            setLoading(true)
            triggerReload()
          } catch (err) {
            toast.error(`Payment verification failed: ${err.message}`)
          }
        },
        prefill: {
          name: membership.student?.fullName,
        },
        theme: { color: '#CC8C08' },
        modal: {
          ondismiss: () => setPayingOnlineId(null),
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (response) => {
        toast.error(`Payment failed: ${response.error.description}`)
        setPayingOnlineId(null)
      })
      rzp.open()
    } catch (err) {
      toast.error(err.message)
      setPayingOnlineId(null)
    }
  }

  const selectedPlan = plans.find((p) => p._id === createForm.planId)

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-fade-in">
      <PageHeader
        title="Memberships"
        subtitle="Assign plans, confirm payments, and track active or scheduled cycles."
        action={
          <Button variant="primary" onClick={() => openCreate()}>
            <PlusIcon className="w-3.5 h-3.5" />
            New Membership
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2.5 items-center justify-between">
        <FilterPills options={STATUS_OPTIONS} value={statusFilter} onChange={handleStatusChange} />
      </div>

      {loadError && (
        <Alert type="error" message={loadError} onDismiss={() => setLoadError(null)} />
      )}

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center h-44 gap-2.5">
            <Spinner size="lg" />
            <p className="text-sand-300 text-xs">Loading memberships…</p>
          </div>
        ) : memberships.length === 0 ? (
          <EmptyState
            Icon={MembershipIcon}
            title="No memberships found"
            description={
              statusFilter
                ? `No ${statusFilter} memberships at the moment.`
                : 'Assign a plan to an active student to create a membership.'
            }
            actionLabel={statusFilter ? 'Show all memberships' : 'New Membership'}
            onAction={() => (statusFilter ? handleStatusChange('') : openCreate())}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-sand-300/12 bg-forest-900/55">
                  {['Student', 'Plan', 'Amount', 'Start', 'Expires', 'Status', 'Actions'].map((h, i) => (
                    <th
                      key={h}
                      className={`text-left text-sand-300 font-semibold px-2.5 py-2.5 sm:px-4 sm:py-2.5 uppercase text-[10px] tracking-wider
                        ${i === 1 ? 'hidden sm:table-cell' : ''}
                        ${i === 3 || i === 4 ? 'hidden md:table-cell' : ''}
                        ${i === 6 ? 'text-right' : ''}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {memberships.map((m, i) => (
                  <tr
                    key={m._id}
                    className={`table-row-hover border-b border-sand-300/10 ${i % 2 === 1 ? 'bg-forest-900/25' : ''}`}
                  >
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                      {m.student?._id ? (
                        <Link
                          to={`/students/${m.student._id}`}
                          className="text-cream-50 font-semibold hover:text-gold-300 transition-colors"
                        >
                          {m.student.fullName}
                        </Link>
                      ) : (
                        <p className="text-cream-50 font-semibold">—</p>
                      )}
                      <p className="text-sand-300 text-[11px] font-mono mt-0.5">{m.student?.studentId}</p>
                      <p className="text-sand-200 text-[11px] sm:hidden mt-0.5">{m.planSnapshot?.name}</p>
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-cream-200 hidden sm:table-cell">
                      {m.planSnapshot?.name}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-gold-300 font-bold tabular-nums whitespace-nowrap">
                      {formatINR(m.amountPaise)}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-sand-200 text-xs sm:text-[13px] hidden md:table-cell whitespace-nowrap tabular-nums">
                      {formatDate(m.startDate)}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-sand-200 text-xs sm:text-[13px] hidden md:table-cell whitespace-nowrap tabular-nums">
                      {formatDate(m.expiresAt)}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5"><Badge status={m.status} /></td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        {m.status === 'pending' && (
                          <>
                            <Button variant="primary" size="sm" onClick={() => openActivate(m)}>
                              Activate
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              loading={payingOnlineId === m._id}
                              onClick={() => handleSendOnlinePayment(m)}
                              title="Collect payment via Razorpay"
                            >
                              <LinkIcon className="w-3 h-3" />
                              <span className="hidden sm:inline">Pay Online</span>
                            </Button>
                          </>
                        )}
                        {['pending', 'active', 'scheduled'].includes(m.status) && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTarget(m)}
                            title="Cancel membership"
                          >
                            <TrashIcon className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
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

      {/* ── Create Membership Modal ── */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Assign Membership"
        subtitle="Creates a pending membership ready for payment"
      >
        {loadingOptions ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2.5">
            <Spinner size="md" />
            <p className="text-sand-300 text-[11px]">Loading students and plans…</p>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3">
            <Alert type="error" message={createError} onDismiss={() => setCreateError(null)} />

            <Select
              label="Student *"
              value={createForm.studentId}
              onChange={(e) => setCreateForm((p) => ({ ...p, studentId: e.target.value }))}
              required
            >
              <option value="">Select active student…</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.fullName} ({s.studentId})
                </option>
              ))}
            </Select>

            <Select
              label="Plan *"
              value={createForm.planId}
              onChange={(e) => setCreateForm((p) => ({ ...p, planId: e.target.value }))}
              required
            >
              <option value="">Select active plan…</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} — {formatINR(p.feePaise)}
                </option>
              ))}
            </Select>

            {selectedPlan && (
              <div className="p-3 rounded-lg bg-forest-900/70 border border-gold-500/25 flex items-center justify-between text-[13px]">
                <div>
                  <p className="text-cream-100 font-semibold">{selectedPlan.name}</p>
                  <p className="text-sand-300 text-[11px]">
                    {selectedPlan.durationMonths} month{selectedPlan.durationMonths !== 1 ? 's' : ''} duration
                  </p>
                </div>
                <span className="text-gold-300 font-bold text-sm tabular-nums">
                  {formatINR(selectedPlan.feePaise)}
                </span>
              </div>
            )}

            <p className="text-sand-200 text-[11px] bg-forest-900/60 border border-sand-300/12 rounded-lg px-3 py-2 leading-relaxed">
              Creates a <span className="text-gold-300 font-semibold">pending</span> membership.
              Then use <strong>Activate</strong> for cash/UPI or <strong>Pay Online</strong> for Razorpay.
            </p>

            <div className="flex justify-end gap-2 pt-2.5 border-t border-sand-300/15">
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" loading={creating}>Create Membership</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ── Activate (Cash / UPI) Modal ── */}
      <Modal
        open={!!activateTarget}
        onClose={() => setActivateTarget(null)}
        title="Activate Membership"
        subtitle="Confirm cash or manual UPI payment"
      >
        {activateTarget && (
          <form onSubmit={handleActivate} className="space-y-3">
            <Alert type="error" message={activateError} onDismiss={() => setActivateError(null)} />

            <div className="p-3 rounded-lg bg-forest-900/70 border border-sand-300/15 space-y-2">
              <div className="flex justify-between text-[13px]">
                <span className="text-sand-300">Student</span>
                <span className="text-cream-50 font-semibold">{activateTarget.student?.fullName}</span>
              </div>
              <div className="flex justify-between text-[13px]">
                <span className="text-sand-300">Plan</span>
                <span className="text-cream-100">{activateTarget.planSnapshot?.name}</span>
              </div>
              <div className="flex justify-between items-baseline text-[13px] border-t border-sand-300/12 pt-2 mt-0.5">
                <span className="text-sand-300">Amount Due</span>
                <span className="text-gold-300 font-bold text-base tabular-nums">
                  {formatINR(activateTarget.amountPaise)}
                </span>
              </div>
            </div>

            <Select
              label="Payment Mode *"
              value={activateForm.paymentMode}
              onChange={(e) => setActivateForm((p) => ({ ...p, paymentMode: e.target.value }))}
              required
            >
              <option value="cash">Cash</option>
              <option value="manual_upi">Manual UPI</option>
            </Select>

            <Input
              label="Reference / Transaction ID"
              placeholder="Optional for cash, recommended for UPI"
              value={activateForm.paymentReference}
              onChange={(e) => setActivateForm((p) => ({ ...p, paymentReference: e.target.value }))}
            />

            <div className="flex justify-end gap-2 pt-2.5 border-t border-sand-300/15">
              <Button type="button" variant="secondary" onClick={() => setActivateTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={activating}>Confirm &amp; Activate</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ── Delete Confirm Modal ── */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Cancel Membership"
        subtitle="This will mark the membership as cancelled"
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-3">
            <p className="text-sand-200 text-[13px]">
              Cancel the{' '}
              <span className="text-gold-300 font-semibold capitalize">{deleteTarget.status}</span>{' '}
              membership for{' '}
              <span className="text-cream-50 font-semibold">{deleteTarget.student?.fullName}</span>?
            </p>
            <div className="p-3 rounded-lg bg-forest-900/70 border border-sand-300/15 space-y-1 text-[13px]">
              <div className="flex justify-between">
                <span className="text-sand-300">Plan</span>
                <span className="text-cream-100">{deleteTarget.planSnapshot?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sand-300">Amount</span>
                <span className="text-gold-300 font-bold">{formatINR(deleteTarget.amountPaise)}</span>
              </div>
              {deleteTarget.expiresAt && (
                <div className="flex justify-between">
                  <span className="text-sand-300">Expires</span>
                  <span className="text-cream-100">{formatDate(deleteTarget.expiresAt)}</span>
                </div>
              )}
            </div>
            <p className="text-sand-300 text-[11px] bg-forest-900/60 border border-sand-300/12 rounded-lg px-3 py-2">
              The membership will be marked as <span className="text-gold-300 font-semibold">cancelled</span> and kept in history. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-sand-300/15">
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>Keep it</Button>
              <Button variant="danger" loading={deleting} onClick={handleDelete}>Yes, Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
