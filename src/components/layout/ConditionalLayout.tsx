'use client'

import { usePathname } from 'next/navigation'
import Sidebar from './Sidebar'

// Pages that should render WITHOUT the sidebar (public / auth pages)
const PUBLIC_ROUTES = ['/book', '/login', '/privacy']

export default function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isPublic = PUBLIC_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/'))

  if (isPublic) {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto" style={{ marginLeft: 'var(--sidebar-width)' }}>
        {children}
      </main>
    </div>
  )
}
