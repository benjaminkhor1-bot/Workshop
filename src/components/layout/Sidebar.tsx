'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, ClipboardList, Users, Wrench,
  Calendar, Settings, Bell, Truck, InboxIcon, LogOut,
} from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'
import { useEffect, useState } from 'react'

const mainNav = [
  { label: 'Dashboard',  href: '/',               icon: LayoutDashboard },
  { label: 'Jobs',       href: '/bookings',        icon: ClipboardList },
  { label: 'Requests',   href: '/admin/requests',  icon: InboxIcon, badge: 'live' },
]
const mgmtNav = [
  { label: 'Schedule',    href: '/schedule',    icon: Calendar },
  { label: 'Customers',   href: '/customers',   icon: Users },
  { label: 'Technicians', href: '/technicians', icon: Wrench },
  { label: 'Services',    href: '/services',    icon: Truck },
  { label: 'Follow-Ups',  href: '/followups',   icon: Bell },
  { label: 'Settings',    href: '/settings',    icon: Settings },
]

function NavItem({ label, href, icon: Icon, badge, liveCount }: {
  label: string; href: string; icon: any; badge?: string; liveCount?: number
}) {
  const pathname = usePathname()
  const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
  const displayBadge = badge === 'live' ? (liveCount && liveCount > 0 ? String(liveCount) : null) : badge
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 relative"
      style={active ? { background: 'rgba(245,158,11,0.08)', color: '#fbbf24' } : { color: '#8b949e' }}
    >
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-amber-400 rounded-r-full" />
      )}
      <Icon className="w-4 h-4 shrink-0" />
      <span className="flex-1">{label}</span>
      {displayBadge && (
        <span className="text-[10px] font-bold bg-amber-500 text-white rounded-full px-1.5 py-0.5 leading-none">
          {displayBadge}
        </span>
      )}
    </Link>
  )
}

export default function Sidebar() {
  const router = useRouter()
  const [userEmail,     setUserEmail]     = useState<string | null>(null)
  const [signingOut,    setSigningOut]    = useState(false)
  const [pendingCount,  setPendingCount]  = useState<number>(0)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null)
    })
    // Fetch live pending requests count
    supabase
      .from('booking_requests')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', process.env.NEXT_PUBLIC_ORG_ID!)
      .eq('status', 'pending')
      .then(({ count }) => setPendingCount(count || 0))
  }, [])

  async function handleSignOut() {
    setSigningOut(true)
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  // Derive initials from email
  const initials = userEmail
    ? userEmail.split('@')[0].slice(0, 2).toUpperCase()
    : 'BK'

  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 flex flex-col"
      style={{ width: 'var(--sidebar-width)', background: '#0D1117' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid #21262D' }}>
        <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shrink-0">
          <Wrench className="w-4 h-4 text-white" strokeWidth={2.5} />
        </div>
        <div>
          <p className="text-white font-bold text-sm leading-none tracking-tight">WorkshopOS</p>
          <p className="text-[11px] mt-0.5" style={{ color: '#6e7681' }}>by Peak with AI</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#484f58' }}>
          Main
        </p>
        {mainNav.map(item => (
          <NavItem key={item.href} {...item} liveCount={item.badge === 'live' ? pendingCount : undefined} />
        ))}

        <p className="px-3 pt-4 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#484f58' }}>
          Management
        </p>
        {mgmtNav.map(item => <NavItem key={item.href} {...item} />)}
      </nav>

      {/* User + Logout footer */}
      <div className="p-3 space-y-2" style={{ borderTop: '1px solid #21262D' }}>
        {/* Outlet indicator */}
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg" style={{ background: '#161B22' }}>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">Lean Sheng Trucks</p>
            <p className="text-[11px]" style={{ color: '#6e7681' }}>Bukit Mertajam &middot; 2 outlets</p>
          </div>
        </div>

        {/* User row + sign out */}
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-7 h-7 rounded-full bg-amber-600 flex items-center justify-center text-white text-[10px] font-bold ring-2 ring-amber-900 shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{userEmail ?? 'Admin'}</p>
          </div>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-500 hover:text-red-400"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}
