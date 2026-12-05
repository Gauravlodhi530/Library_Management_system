import { memo } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { MenuIcon, ChevronRightIcon } from '../ui/Icons'

const ROUTE_META = {
  '/dashboard':         { label: 'Dashboard',          subtitle: 'Operations overview' },
  '/students':          { label: 'Students',           subtitle: 'Directory & profiles' },
  '/memberships':       { label: 'Memberships',        subtitle: 'Subscriptions & renewals' },
  '/plans':             { label: 'Plans',              subtitle: 'Pricing tiers' },
  '/payments':          { label: 'Payments',           subtitle: 'Transactions & receipts' },
  '/student/dashboard': { label: 'My Dashboard',       subtitle: 'Membership, profile & payments' },
  '/student/profile':   { label: 'Profile & Security', subtitle: 'Personal details & password' },
}

export default memo(function Topbar({ onMenuClick }) {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const base = '/' + pathname.split('/')[1]
  const meta = ROUTE_META[pathname] ?? ROUTE_META[base] ?? { label: 'Library Management', subtitle: '' }

  const isProfile = base === '/students' && pathname.split('/').length > 2
  const isStudent = user?.role === 'student'
  const displayName = user?.fullName ?? user?.name ?? (isStudent ? 'Student' : 'Admin')
  const initial = displayName?.[0]?.toUpperCase() ?? (isStudent ? 'S' : 'A')

  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 px-3.5 sm:px-5 py-2.5
      bg-forest-900/80 border-b border-sand-300/12 backdrop-blur-xl shadow-[0_4px_20px_rgba(4,14,10,0.25)]">

      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={onMenuClick}
        className="lg:hidden text-sand-200 hover:text-cream-50 p-1 rounded-md
          hover:bg-cream-100/10 transition-all cursor-pointer"
        aria-label="Open navigation"
      >
        <MenuIcon className="w-4.5 h-4.5" />
      </button>

      {/* Title / Breadcrumb */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        {isProfile ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
            <Link
              to="/students"
              className="text-sand-300 hover:text-gold-300 text-xs font-medium transition-colors hidden sm:block"
            >
              Students
            </Link>
            <ChevronRightIcon className="w-3 h-3 text-sand-400 hidden sm:block shrink-0" />
            <span className="text-cream-50 font-semibold text-sm truncate">Student Profile</span>
          </nav>
        ) : (
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="text-cream-50 font-semibold text-sm sm:text-base truncate tracking-tight">
              {meta.label}
            </h1>
            {meta.subtitle && (
              <span className="text-sand-300 text-[11px] hidden md:inline truncate">
                {meta.subtitle}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Right: status + user chip */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="hidden sm:flex items-center px-2.5 py-0.5 rounded-full
          bg-gold-500/12 border border-gold-500/35">
          <span className="text-gold-200 text-[11px] font-medium">
            {isStudent ? 'Student Portal' : 'Active Session'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg
          glass-subtle border border-sand-300/18 cursor-default">
          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-gold-300 to-gold-500
            flex items-center justify-center text-forest-950 font-bold text-[10px] shrink-0">
            {initial}
          </div>
          <span className="text-cream-100 text-[11px] font-medium hidden sm:block max-w-28 truncate">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  )
})
