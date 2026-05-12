'use client'

import { Bell, Search, Plus } from 'lucide-react'
import Link from 'next/link'

export default function Header({ title }: { title?: string }) {
  return (
    <header
      className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-30"
      style={{ boxShadow: '0 1px 0 rgba(0,0,0,0.04)' }}
    >
      <div className="flex items-center gap-4">
        {title && (
          <h1 className="text-base font-semibold text-gray-900 tracking-tight">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div
          className="hidden md:flex items-center gap-2 rounded-lg px-3 py-1.5 w-60 border"
          style={{ background: '#F8F7F5', borderColor: '#E5E7EB' }}
        >
          <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search jobs, customers..."
            className="bg-transparent text-sm text-gray-600 placeholder:text-gray-400 outline-none w-full"
          />
        </div>

        <Link href="/bookings/new" className="btn-primary text-xs py-1.5 px-3">
          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          New Job
        </Link>

        <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <Bell className="w-4 h-4 text-gray-500" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full ring-2 ring-white" />
        </button>

        <div className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-white text-xs font-bold tracking-tight ring-2 ring-amber-100">
          BK
        </div>
      </div>
    </header>
  )
}
