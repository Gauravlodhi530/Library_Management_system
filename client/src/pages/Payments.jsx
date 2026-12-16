import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getPayments, createManualPayment, createOnlineOrder, verifyOnlinePayment } from '../services/paymentService'
import { getMemberships } from '../services/membershipService'
import { useToast } from '../hooks/useToast'
import { formatDate, formatINR, formatDateTime } from '../utils/format'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import Pagination from '../components/ui/Pagination'
import Alert from '../components/ui/Alert'
import Table from '../components/ui/Table'
import Button from '../components/ui/Button'
import Select from '../components/ui/Select'
import Input from '../components/ui/Input'
import PageHeader from '../components/ui/PageHeader'
import FilterPills from '../components/ui/FilterPills'
import EmptyState from '../components/ui/EmptyState'
import { PaymentsIcon, PlusIcon, RefreshIcon, ReceiptIcon, LinkIcon, MembershipIcon } from '../components/ui/Icons'

const STATUS_OPTS = ['', 'pending', 'paid', 'failed', 'refunded']

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 border-b border-sand-300/10 last:border-0">
      <span className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold">{label}</span>
      <div className="text-cream-100 text-[13px] font-medium">{value ?? '—'}</div>
    </div>
  )
}

export default function Payments() {
  const toast = useToast()

  const [payments, setPayments] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState(null)

  // Pending memberships section
  const [pendingMemberships, setPendingMemberships] = useState([])
  const [pendingLoading, setPendingLoading] = useState(true)
  const [pendingLoadError, setPendingLoadError] = useState(null)
  const [payingOnlineId, setPayingOnlineId] = useState(null)

  // Manual payment modal
  const [manualOpen, setManualOpen] = useState(false)
  const [loadingPending, setLoadingPending] = useState(false)
  const [manualPendingList, setManualPendingList] = useState([])
  const [manualForm, setManualForm] = useState({ membershipId: '', method: 'cash', reference: '' })
  const [recording, setRecording] = useState(false)
  const [manualError, setManualError] = useState(null)

  const triggerReload = useCallback(() => {
    setPendingLoading(true)
    setPendingLoadError(null)
    setReloadKey((k) => k + 1)
  }, [])

  // Load payments list
  useEffect(() => {
    let cancelled = false
    getPayments({ status: statusFilter || undefined, page, limit: 15 })
      .then(({ data }) => {
        if (cancelled) return
        setPayments(data.data ?? [])
        setPagination(data.pagination ?? null)
        setLoadError(null)
      })
      .catch((err) => { if (!cancelled) setLoadError(err.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [statusFilter, page, reloadKey])

  // Load pending memberships (awaiting payment)
  useEffect(() => {
    let cancelled = false
    getMemberships({ status: 'pending', limit: 100 })
      .then(({ data }) => {
        if (cancelled) return
        setPendingMemberships(data.data ?? [])
      })
      .catch((err) => {
        if (!cancelled) setPendingLoadError(err.message)
      })
      .finally(() => { if (!cancelled) setPendingLoading(false) })
    return () => { cancelled = true }
  }, [reloadKey])

  const handleStatusChange = (val) => { setStatusFilter(val); setPage(1); setLoading(true) }
  const handlePageChange = (nextPage) => { setPage(nextPage); setLoading(true) }
  const handleRefresh = () => { setLoading(true); triggerReload() }

  // Retry payment from a failed/pending payment record
  const handleRetryPayment = (payment) => {
    if (!payment?.membership?._id) return
    // Build a minimal membership-like object so handleOnlinePayment can reuse it
    const membershipLike = {
      _id: payment.membership._id,
      planSnapshot: payment.membership.planSnapshot ?? {},
      student: payment.student ?? {},
      amountPaise: payment.amountPaise,
    }
    handleOnlinePayment(membershipLike)
  }

  // Razorpay online payment
  const handleOnlinePayment = async (membership) => {
    setPayingOnlineId(membership._id)
    try {
      const { data } = await createOnlineOrder({ membershipId: membership._id })
      const { orderId, amount, currency, keyId } = data.data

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
            toast.success(verifyRes.data.message || 'Payment verified!')
            triggerReload()
          } catch (err) {
            toast.error(`Verification failed: ${err.message}`)
          }
        },
        prefill: { name: membership.student?.fullName },
        theme: { color: '#CC8C08' },
        modal: { ondismiss: () => setPayingOnlineId(null) },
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

  // Manual payment modal
  const openManualModal = async () => {
    setManualError(null)
    setManualForm({ membershipId: '', method: 'cash', reference: '' })
    setManualOpen(true)
    setLoadingPending(true)
    try {
      const { data } = await getMemberships({ status: 'pending', limit: 100 })
      setManualPendingList(data.data ?? [])
    } catch (err) {
      setManualError(err.message)
    } finally {
      setLoadingPending(false)
    }
  }

  const handleRecordManual = async (e) => {
    e.preventDefault()
    setManualError(null)
    setRecording(true)
    try {
      const { data } = await createManualPayment({
        membershipId: manualForm.membershipId,
        method: manualForm.method,
        reference: manualForm.reference.trim() || undefined,
      })
      toast.success(data.message || 'Manual payment recorded')
      setManualOpen(false)
      triggerReload()
    } catch (err) {
      setManualError(err.message)
    } finally {
      setRecording(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-fade-in">
      <PageHeader
        title="Payments"
        subtitle="Collect online payments, record cash/UPI, and audit all receipts."
        action={
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={handleRefresh} disabled={loading}>
              <RefreshIcon className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="primary" onClick={openManualModal}>
              <PlusIcon className="w-3.5 h-3.5" />
              Record Manual Payment
            </Button>
          </div>
        }
      />

      {/* ── Pending Memberships - Awaiting Payment ── */}
      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-sand-300/12 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <MembershipIcon className="w-3.5 h-3.5 text-gold-400" />
            <h3 className="text-cream-50 font-bold text-[13px]">Pending Payments</h3>
            {!pendingLoading && pendingMemberships.length > 0 && (
              <span className="bg-gold-500/20 text-gold-300 text-[11px] font-bold px-1.5 py-0.5 rounded-full border border-gold-500/30">
                {pendingMemberships.length}
              </span>
            )}
          </div>
          <p className="text-sand-300 text-[11px]">Memberships assigned but payment not yet collected</p>
        </div>

        {pendingLoadError && (
          <div className="px-4 pt-3">
            <Alert
              type="error"
              message={pendingLoadError}
              onDismiss={() => setPendingLoadError(null)}
            />
          </div>
        )}

        {pendingLoading ? (
          <div className="flex items-center justify-center h-20 gap-2.5">
            <Spinner size="sm" />
            <p className="text-sand-300 text-xs">Loading…</p>
          </div>
        ) : pendingLoadError ? (
          <div className="px-4 py-5 text-center">
            <p className="text-sand-300 text-xs">Pending payments are temporarily unavailable.</p>
          </div>
        ) : pendingMemberships.length === 0 ? (
          <div className="px-4 py-5 text-center">
            <p className="text-sand-300 text-xs">No pending memberships — all payments are collected.</p>
          </div>
        ) : (
          <Table>
              <thead>
                <tr className="border-b border-sand-300/10 bg-forest-900/45">
                  {['Student', 'Plan', 'Amount Due', 'Assigned On', 'Actions'].map((h, i) => (
                    <th
                      key={h}
                      className={`text-left text-sand-300 font-semibold px-2.5 py-2.5 sm:px-4 uppercase text-[10px] tracking-wider
                        ${i === 1 ? 'hidden sm:table-cell' : ''}
                        ${i === 3 ? 'hidden md:table-cell' : ''}
                        ${i === 4 ? 'text-right' : ''}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pendingMemberships.map((m, i) => (
                  <tr
                    key={m._id}
                    className={`border-b border-sand-300/10 ${i % 2 === 1 ? 'bg-forest-900/25' : ''}`}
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
                        <span className="text-cream-50 font-semibold">—</span>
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
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-sand-300 text-[11px] hidden md:table-cell tabular-nums whitespace-nowrap">
                      {formatDate(m.createdAt)}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        <Button
                          variant="primary"
                          size="sm"
                          loading={payingOnlineId === m._id}
                          onClick={() => handleOnlinePayment(m)}
                          title="Collect via Razorpay"
                        >
                          <LinkIcon className="w-3 h-3" />
                          <span className="hidden sm:inline">Pay Online</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setManualForm((p) => ({ ...p, membershipId: m._id }))
                            openManualModal()
                          }}
                          title="Record cash or UPI"
                        >
                          <span className="hidden sm:inline">Cash / UPI</span>
                          <span className="sm:hidden">Cash</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
          </Table>
        )}
      </Card>

      {/* ── All Payments Table ── */}
      <div className="flex flex-wrap gap-2.5 items-center justify-between">
        <FilterPills options={STATUS_OPTS} value={statusFilter} onChange={handleStatusChange} />
      </div>

      {loadError && (
        <Alert type="error" message={loadError} onDismiss={() => setLoadError(null)} />
      )}

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex flex-col justify-center items-center h-44 gap-2.5">
            <Spinner size="lg" />
            <p className="text-sand-300 text-xs">Loading payments…</p>
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            Icon={PaymentsIcon}
            title="No payments found"
            description={
              statusFilter
                ? `No ${statusFilter} payment records found.`
                : 'Recorded cash, UPI, and Razorpay payments will appear here.'
            }
            actionLabel={statusFilter ? 'Show all payments' : 'Record Manual Payment'}
            onAction={() => (statusFilter ? handleStatusChange('') : openManualModal())}
          />
        ) : (
          <Table>
              <thead>
                <tr className="border-b border-sand-300/12 bg-forest-900/55">
                  {['Student', 'Amount', 'Method', 'Date', 'Status', 'Receipt'].map((h, i) => (
                    <th
                      key={h}
                      className={`text-left text-sand-300 font-semibold px-2.5 py-2.5 sm:px-4 sm:py-2.5 uppercase text-[10px] tracking-wider
                        ${i === 2 ? 'hidden sm:table-cell' : ''}
                        ${i === 3 ? 'hidden md:table-cell' : ''}
                        ${i === 5 ? 'text-right' : ''}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((p, i) => (
                  <tr
                    key={p._id}
                    onClick={() => setSelected(p)}
                    className={`table-row-hover border-b border-sand-300/10 cursor-pointer
                      ${i % 2 === 1 ? 'bg-forest-900/25' : ''}`}
                  >
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                      <p className="text-cream-50 font-semibold">{p.student?.fullName ?? '—'}</p>
                      <p className="text-sand-300 text-[11px] font-mono mt-0.5">{p.student?.phone}</p>
                      <p className="text-sand-300 text-[11px] sm:hidden mt-0.5 capitalize">
                        {p.method?.replace(/_/g, ' ')} · {formatDate(p.createdAt)}
                      </p>
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-gold-300 font-bold tabular-nums whitespace-nowrap">
                      {formatINR(p.amountPaise)}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 hidden sm:table-cell">
                      <Badge status={p.method} label={p.method?.replace(/_/g, ' ')} />
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-sand-200 text-xs sm:text-[13px] hidden md:table-cell whitespace-nowrap tabular-nums">
                      {formatDate(p.createdAt)}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge status={p.status} />
                        {p.status === 'pending' && p.membership?._id && (
                          <Button
                            variant="primary"
                            size="sm"
                            loading={payingOnlineId === p.membership._id}
                            onClick={(e) => { e.stopPropagation(); handleRetryPayment(p) }}
                            title="Retry online payment"
                          >
                            <RefreshIcon className="w-3 h-3" />
                            <span className="hidden sm:inline">Retry</span>
                          </Button>
                        )}
                      </div>
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-right whitespace-nowrap">
                      <span className="text-gold-300 text-[11px] font-semibold hover:text-gold-200 transition-colors">
                        {p.receiptNumber || 'View →'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
          </Table>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-2.5 border-t border-sand-300/12 bg-forest-900/30">
            <Pagination pagination={pagination} onPageChange={handlePageChange} />
          </div>
        )}
      </Card>

      {/* ── Payment Detail Modal ── */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Payment Receipt"
        subtitle={selected?.receiptNumber || 'Transaction details'}
        maxWidth="max-w-sm"
      >
        {selected && (
          <div className="space-y-2.5">
            {/* Status banner */}
            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
              selected.status === 'paid'
                ? 'bg-emerald-700/25 border-emerald-500/35'
                : selected.status === 'pending'
                ? 'bg-gold-500/10 border-gold-500/30'
                : 'bg-forest-900/75 border-sand-300/20'
            }`}>
              <Badge status={selected.status} />
              <span className="text-[11px] text-sand-200 capitalize font-medium">
                {selected.status === 'paid'
                  ? `Paid on ${formatDateTime(selected.paidAt)}`
                  : selected.status === 'pending'
                  ? 'Awaiting payment confirmation'
                  : `Payment ${selected.status}`}
              </span>
            </div>

            {/* Retry button for failed or pending online payments */}
            {selected.status === 'pending' && selected.membership?._id && (
              <Button
                variant="primary"
                className="w-full justify-center"
                loading={payingOnlineId === selected.membership._id}
                onClick={() => { handleRetryPayment(selected); setSelected(null) }}
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                Retry Payment
              </Button>
            )}

            {selected.receiptNumber && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gold-500/10 border border-gold-500/30">
                <ReceiptIcon className="w-3.5 h-3.5 text-gold-300 shrink-0" />
                <span className="font-mono text-[11px] font-semibold text-gold-200">
                  {selected.receiptNumber}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-x-3">
              <DetailRow
                label="Student"
                value={
                  selected.student?._id ? (
                    <Link
                      to={`/students/${selected.student._id}`}
                      onClick={() => setSelected(null)}
                      className="text-gold-300 hover:underline"
                    >
                      {selected.student.fullName}
                    </Link>
                  ) : '—'
                }
              />
              <DetailRow label="Phone" value={<span className="font-mono">{selected.student?.phone}</span>} />
              <DetailRow
                label="Amount"
                value={<span className="text-gold-300 font-bold tabular-nums">{formatINR(selected.amountPaise)}</span>}
              />
              <DetailRow label="Currency" value={selected.currency} />
              <DetailRow label="Method" value={<span className="capitalize">{selected.method?.replace(/_/g, ' ')}</span>} />
              <DetailRow label="Status" value={<Badge status={selected.status} />} />
              <DetailRow label="Created" value={<span className="tabular-nums">{formatDateTime(selected.createdAt)}</span>} />
              <DetailRow label="Paid At" value={<span className="tabular-nums">{formatDateTime(selected.paidAt)}</span>} />
              {selected.reference && (
                <DetailRow label="Reference" value={<span className="font-mono text-[11px]">{selected.reference}</span>} />
              )}
              {selected.confirmedBy?.name && (
                <DetailRow label="Confirmed By" value={selected.confirmedBy.name} />
              )}
            </div>

            {selected.membership && (
              <div className="p-3 rounded-lg bg-forest-900/70 border border-sand-300/15 space-y-1.5">
                <p className="text-sand-300 text-[10px] uppercase tracking-widest font-semibold mb-1.5">
                  Linked Membership
                </p>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-sand-300">Status</span>
                  <Badge status={selected.membership.status} />
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-sand-300">Start</span>
                  <span className="text-cream-100 tabular-nums">{formatDate(selected.membership.startDate)}</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-sand-300">Expires</span>
                  <span className="text-cream-100 tabular-nums">{formatDate(selected.membership.expiresAt)}</span>
                </div>
              </div>
            )}

            {selected.gateway?.orderId && (
              <div className="p-3 rounded-lg bg-forest-900/70 border border-sand-300/15 font-mono text-[11px] space-y-1">
                <p className="text-sand-300 uppercase tracking-widest font-sans font-semibold mb-1 text-[10px]">
                  Razorpay Gateway
                </p>
                <p className="text-sand-300">Order: <span className="text-cream-100">{selected.gateway.orderId}</span></p>
                {selected.gateway.paymentId && (
                  <p className="text-sand-300">Payment ID: <span className="text-cream-100">{selected.gateway.paymentId}</span></p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ── Record Manual Payment Modal ── */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Record Manual Payment"
        subtitle="Generates a receipt and activates the membership"
      >
        {loadingPending ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2.5">
            <Spinner size="md" />
            <p className="text-sand-300 text-[11px]">Loading pending memberships…</p>
          </div>
        ) : (
          <form onSubmit={handleRecordManual} className="space-y-3">
            <Alert type="error" message={manualError} onDismiss={() => setManualError(null)} />

            <Select
              label="Pending Membership *"
              value={manualForm.membershipId}
              onChange={(e) => setManualForm((p) => ({ ...p, membershipId: e.target.value }))}
              required
            >
              <option value="">
                {manualPendingList.length === 0
                  ? 'No pending memberships available'
                  : 'Select pending membership…'}
              </option>
              {manualPendingList.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.student?.fullName} — {m.planSnapshot?.name} ({formatINR(m.amountPaise)})
                </option>
              ))}
            </Select>

            <Select
              label="Payment Method *"
              value={manualForm.method}
              onChange={(e) => setManualForm((p) => ({ ...p, method: e.target.value }))}
              required
            >
              <option value="cash">Cash</option>
              <option value="manual_upi">Manual UPI</option>
            </Select>

            <Input
              label="Reference / Transaction ID"
              placeholder="Optional for cash, recommended for UPI"
              value={manualForm.reference}
              onChange={(e) => setManualForm((p) => ({ ...p, reference: e.target.value }))}
            />

            <div className="flex justify-end gap-2 pt-2.5 border-t border-sand-300/15">
              <Button type="button" variant="secondary" onClick={() => setManualOpen(false)}>Cancel</Button>
              <Button
                type="submit"
                variant="primary"
                loading={recording}
                disabled={manualPendingList.length === 0}
              >
                Confirm &amp; Issue Receipt
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
