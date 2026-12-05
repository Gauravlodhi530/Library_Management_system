import { memo } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  DashboardIcon,
  StudentsIcon,
  MembershipIcon,
  PlansIcon,
  PaymentsIcon,
  UserIcon,
  LogoutIcon,
  BookIcon,
  CloseIcon,
} from '../ui/Icons'

const adminNavItems = [
  { to: '/dashboard',   label: 'Dashboard',   Icon: DashboardIcon },
  { to: '/students',    label: 'Students',    Icon: StudentsIcon },
  { to: '/memberships', label: 'Memberships', Icon: MembershipIcon },
  { to: '/plans',       label: 'Plans',       Icon: PlansIcon },
  { to: '/payments',    label: 'Payments',    Icon: PaymentsIcon },
]

const studentNavItems = [
  { to: '/student/dashboard', label: 'My Dashboard',       Icon: DashboardIcon },
  { to: '/student/profile',   label: 'Profile & Security', Icon: UserIcon },
]

const NavItem = memo(({ to, label, Icon, onClose }) => (
  <NavLink
    to={to}
    onClick={onClose}
    className={({ isActive }) =>
      `group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium
       transition-all duration-200 relative
       ${isActive
         ? 'bg-gradient-to-r from-gold-500/16 to-gold-500/6 text-gold-200 border border-gold-500/30 shadow-[inset_0_1px_0_rgba(201,168,76,0.18)]'
         : 'text-sand-200 hover:bg-cream-100/[0.05] hover:text-cream-50 border border-transparent'
       }`
    }
  >
    {({ isActive }) => (
      <>
        {isActive && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-gold-500 rounded-r-full" />
        )}
        <Icon
          className={`w-4 h-4 shrink-0 transition-colors ${
            isActive ? 'text-gold-400' : 'text-sand-300 group-hover:text-gold-300'
          }`}
        />
        <span>{label}</span>
      </>
    )}
  </NavLink>
))
NavItem.displayName = 'NavItem'

export default memo(function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()

  const isStudent = user?.role === 'student'
  const navItems = isStudent ? studentNavItems : adminNavItems
  const displayName = user?.fullName ?? user?.name ?? (isStudent ? 'Student' : 'Admin')
  const displaySub = user?.email || user?.studentId || ''
  const initial = displayName?.[0]?.toUpperCase() ?? (isStudent ? 'S' : 'A')

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-forest-950/80 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-30 h-full w-54 flex flex-col
          bg-forest-900/95 backdrop-blur-2xl border-r border-sand-300/15
          shadow-[4px_0_28px_rgba(8,21,16,0.55)]
          transform transition-transform duration-300 ease-in-out
          ${open ? 'translate-x-0' : '-translate-x-full'}
          lg:relative lg:translate-x-0 lg:z-auto`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between gap-2.5 px-4 py-4 border-b border-sand-300/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold-300 via-gold-500 to-gold-700 flex items-center justify-center shadow-md shrink-0">
              <BookIcon className="w-4 h-4 text-forest-950" />
            </div>
            <div className="min-w-0">
              <p className="text-cream-50 font-bold text-[13px] leading-tight tracking-tight truncate">LibraryMS</p>
              <p className="text-gold-300/90 text-[10px] font-medium truncate">
                {isStudent ? 'Student Portal' : 'Admin Console'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden p-1 rounded-md text-sand-300 hover:text-cream-100 hover:bg-cream-100/10 transition-colors cursor-pointer"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Primary navigation" className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
          <p className="text-sand-400 text-[9px] uppercase tracking-widest font-semibold px-3 mb-2">
            {isStudent ? 'Student Account' : 'Management'}
          </p>
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} onClose={onClose} />
          ))}
        </nav>

        {/* Footer / User */}
        <div className="p-2.5 border-t border-sand-300/15 bg-forest-950/40">
          <div className="flex items-center gap-2.5 px-2 py-1.5 mb-1 rounded-lg bg-cream-100/[0.04] border border-sand-300/15">
            <div className="shrink-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-700 to-forest-800 border border-gold-500/45 flex items-center justify-center text-gold-300 font-bold text-xs">
                {initial}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-cream-50 text-[11px] font-semibold truncate">{displayName}</p>
              <p className="text-sand-300 text-[10px] truncate">{displaySub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium text-sand-200
              hover:bg-cream-100/[0.07] hover:text-gold-300 hover:border-gold-500/30 border border-transparent
              transition-all duration-150 group cursor-pointer"
          >
            <LogoutIcon className="w-3.5 h-3.5 shrink-0 text-sand-300 group-hover:text-gold-300 group-hover:translate-x-0.5 transition-all" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
})
