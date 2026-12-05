import { useState, useEffect, useCallback, memo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getStudents } from '../services/studentService'
import { getMemberships } from '../services/membershipService'
import { getPayments } from '../services/paymentService'
import { getPlans } from '../services/planService'
import { formatINR, formatDate } from '../utils/format'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import {
  StudentsIcon,
  MembershipIcon,
  PlansIcon,
  PaymentsIcon,
  ArrowRightIcon,
  RefreshIcon,
  WarningIcon,
} from '../components/ui/Icons'

// ── Skeleton ──────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-sand-300/10 last:border-0">
      <div className="space-y-1.5">
        <div className="skeleton h-3 w-32 rounded" />
        <div className="skeleton h-2 w-20 rounded" />
      </div>
      <div className="text-right space-y-1.5 flex flex-col items-end">
        <div className="skeleton h-3 w-14 rounded" />
        <div className="skeleton h-4 w-12 rounded-full" />
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <Card className="flex items-start gap-3">
      <div className="skeleton w-10 h-10 rounded-lg shrink-0" />
      <div className="flex-1 space-y-1.5 pt-0.5">
        <div className="skeleton h-2 w-20 rounded" />
        <div className="skeleton h-6 w-14 rounded" />
        <div className="skeleton h-2 w-20 rounded" />
      </div>
    </Card>
  )
}

// ── Stat Card ─────────────────────────────────────────────
const StatCard = memo(function StatCard({ label, value, sub, Icon, to, highlight = false }) {
  const content = (
    <Card
      hover
      className={`flex items-start gap-3 h-full ${
        highlight ? 'border-gold-500/35 bg-gold-500/[0.06]' : ''
      }`}
    >
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
          highlight
            ? 'bg-gradient-to-br from-gold-400 to-gold-600 border-gold-300/50 text-forest-950 shadow-sm'
            : 'bg-gradient-to-br from-gold-500/18 to-emerald-800/30 border-gold-500/25 text-gold-400'
        }`}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold mb-0.5">{label}</p>
        <p className="text-cream-50 text-xl sm:text-2xl font-bold leading-tight tabular-nums">
          {value ?? '—'}
        </p>
        {sub && <p className="text-sand-400 text-[11px] mt-1">{sub}</p>}
      </div>
    </Card>
  )

  return to ? <Link to={to} className="block">{content}</Link> : content
})

// ── Section Header ────────────────────────────────────────
function SectionHeader({ title, to, label = 'View all' }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-cream-50 font-bold text-[13px] gold-accent-left">{title}</h3>
      <Link
        to={to}
        className="text-gold-300 text-[11px] hover:text-gold-200 transition-colors flex items-center gap-1 font-semibold"
      >
        {label}
        <ArrowRightIcon className="w-3 h-3" />
      </Link>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────
export default function Dashboard() {
  const { admin } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentPayments, setRecentPayments] = useState([])
  const [activeMemberships, setActiveMemberships] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDashboard = useCallback(async () => {
    const [studRes, activeMemRes, pendingMemRes, payRes, planRes, expRes] = await Promise.all([
      getStudents({ limit: 1 }),
      getMemberships({ status: 'active', limit: 1 }),
      getMemberships({ status: 'pending', limit: 1 }),
      getPayments({ limit: 5 }),
      getPlans({ status: 'active' }),
      getMemberships({ status: 'active', limit: 5 }),
    ])

    return {
      stats: {
        totalStudents: studRes.data.pagination?.total ?? 0,
        activeMembers: activeMemRes.data.pagination?.total ?? 0,
        pendingMembers: pendingMemRes.data.pagination?.total ?? 0,
        activePlans: planRes.data.count ?? 0,
      },
      recentPayments: payRes.data.data ?? [],
      activeMemberships: expRes.data.data ?? [],
    }
  }, [])

  useEffect(() => {
    // Don't fetch until admin session is confirmed
    if (!admin) return

    let cancelled = false
    fetchDashboard()
      .then((res) => {
        if (cancelled) return
        setStats(res.stats)
        setRecentPayments(res.recentPayments)
        setActiveMemberships(res.activeMemberships)
        setError(null)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [fetchDashboard, admin])

  const handleRefresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchDashboard()
      setStats(res.stats)
      setRecentPayments(res.recentPayments)
      setActiveMemberships(res.activeMemberships)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto animate-fade-in">
      <PageHeader
        title="Overview"
        subtitle={new Date().toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
        action={
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={handleRefresh} disabled={loading}>
              <RefreshIcon className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link to="/memberships">
              <Button variant="primary" size="sm">
                Assign Membership
              </Button>
            </Link>
          </div>
        }
      />

      {error && (
        <Alert
          type="error"
          message={`Failed to load dashboard data: ${error}`}
          onDismiss={() => setError(null)}
        />
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <StatCard
            label="Total Students"
            value={stats?.totalStudents?.toLocaleString('en-IN')}
            sub="Registered accounts"
            Icon={StudentsIcon}
            to="/students"
          />
          <StatCard
            label="Active Memberships"
            value={stats?.activeMembers?.toLocaleString('en-IN')}
            sub="Currently valid"
            Icon={MembershipIcon}
            to="/memberships"
          />
          <StatCard
            label="Pending Activations"
            value={stats?.pendingMembers?.toLocaleString('en-IN')}
            sub="Awaiting payment confirmation"
            Icon={WarningIcon}
            to="/memberships"
            highlight={(stats?.pendingMembers ?? 0) > 0}
          />
          <StatCard
            label="Active Plans"
            value={stats?.activePlans?.toLocaleString('en-IN')}
            sub="Available to assign"
            Icon={PlansIcon}
            to="/plans"
          />
        </div>
      )}

      {/* Two column panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Payments */}
        <Card>
          <SectionHeader title="Recent Payments" to="/payments" />
          {loading ? (
            <div className="space-y-0">
              {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : recentPayments.length === 0 ? (
            <EmptyState
              Icon={PaymentsIcon}
              title="No payments recorded yet"
              description="Confirmed online and manual payments will appear here."
              className="py-8"
            />
          ) : (
            <div className="divide-y divide-sand-300/10">
              {recentPayments.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between gap-2.5 py-2.5 table-row-hover -mx-1.5 px-1.5 rounded-lg"
                >
                  <div className="min-w-0">
                    {p.student?._id ? (
                      <Link
                        to={`/students/${p.student._id}`}
                        className="text-cream-100 text-[13px] font-semibold hover:text-gold-300 transition-colors truncate block"
                      >
                        {p.student.fullName}
                      </Link>
                    ) : (
                      <p className="text-cream-100 text-[13px] font-semibold truncate">—</p>
                    )}
                    <p className="text-sand-300 text-[11px] mt-0.5 tabular-nums">
                      {formatDate(p.createdAt)}
                      {p.method ? ` · ${p.method.replace(/_/g, ' ')}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-gold-300 text-[13px] font-bold tabular-nums">{formatINR(p.amountPaise)}</p>
                    <Badge status={p.status} className="mt-0.5" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Active Memberships */}
        <Card>
          <SectionHeader title="Active Memberships" to="/memberships" />
          {loading ? (
            <div className="space-y-0">
              {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : activeMemberships.length === 0 ? (
            <EmptyState
              Icon={MembershipIcon}
              title="No active memberships"
              description="Assign and activate a membership to track student access."
              className="py-8"
            />
          ) : (
            <div className="divide-y divide-sand-300/10">
              {activeMemberships.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between gap-2.5 py-2.5 table-row-hover -mx-1.5 px-1.5 rounded-lg"
                >
                  <div className="min-w-0">
                    {m.student?._id ? (
                      <Link
                        to={`/students/${m.student._id}`}
                        className="text-cream-100 text-[13px] font-semibold hover:text-gold-300 transition-colors truncate block"
                      >
                        {m.student.fullName}
                      </Link>
                    ) : (
                      <p className="text-cream-100 text-[13px] font-semibold truncate">—</p>
                    )}
                    <p className="text-sand-300 text-[11px] mt-0.5 truncate">{m.planSnapshot?.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sand-400 text-[10px] uppercase tracking-wider">Expires</p>
                    <p className="text-cream-100 text-[11px] font-semibold mt-0.5 tabular-nums">
                      {formatDate(m.expiresAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
