'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/layout/Header'
import { Search, Phone, Building2, Truck, ArrowRight, UserPlus, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'
import { getInitials } from '@/lib/utils'

interface Customer {
  id:           string
  company_name: string | null
  contact_name: string
  phone:        string | null
  city:         string | null
  lead_status:  string
  created_at:   string
  vehicle_count: number
  job_count:     number
  last_service:  string | null
}

const statusColors: Record<string, string> = {
  new:      'bg-blue-100 text-blue-700',
  active:   'bg-green-100 text-green-700',
  inactive: 'bg-gray-100 text-gray-500',
  lost:     'bg-red-100 text-red-500',
}
const statusLabels: Record<string, string> = {
  new: 'New', active: 'Active', inactive: 'Inactive', lost: 'Lost'
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState('')
  const [search,    setSearch]    = useState('')
  const [filter,    setFilter]    = useState<string>('all')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const { data, error: err } = await supabase
        .from('customers')
        .select(`
          id, company_name, contact_name, phone, city, lead_status, created_at,
          vehicles:vehicles(id),
          jobs:jobs(id, actual_end)
        `)
        .eq('org_id', DEFAULT_ORG_ID)
        .order('created_at', { ascending: false })

      if (err) throw err

      const mapped: Customer[] = (data || []).map((c: any) => {
        const jobs = c.jobs || []
        const completedJobs = jobs.filter((j: any) => j.actual_end)
        const lastJob = completedJobs.sort((a: any, b: any) =>
          new Date(b.actual_end).getTime() - new Date(a.actual_end).getTime()
        )[0]
        return {
          id:           c.id,
          company_name: c.company_name,
          contact_name: c.contact_name,
          phone:        c.phone,
          city:         c.city,
          lead_status:  c.lead_status,
          created_at:   c.created_at,
          vehicle_count: (c.vehicles || []).length,
          job_count:     jobs.length,
          last_service:  lastJob
            ? new Date(lastJob.actual_end).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
            : null,
        }
      })
      setCustomers(mapped)
    } catch (e: any) {
      setError(e.message || 'Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = customers.filter(c => {
    const matchSearch = !search ||
      (c.company_name || '').toLowerCase().includes(search.toLowerCase()) ||
      c.contact_name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone || '').includes(search)
    const matchFilter = filter === 'all' || c.lead_status === filter
    return matchSearch && matchFilter
  })

  return (
    <div>
      <Header title="Customers" />
      <div className="p-6 space-y-5 max-w-7xl">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Customers</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {loading ? 'Loading...' : `${customers.length} total customers`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={loading}
              className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5" /> Add Customer
            </button>
          </div>
        </div>

        {error && (
          <div className="alert-red text-sm text-red-700">{error}</div>
        )}

        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="input pl-9 text-sm" placeholder="Search name, company, phone..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-1.5">
            {['all', 'new', 'active', 'inactive', 'lost'].map(s => (
              <button key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === s
                    ? 'bg-amber-500 text-white'
                    : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}>
                {s === 'all' ? 'All' : statusLabels[s]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="card divide-y divide-gray-50">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="px-5 py-4 flex items-center gap-4 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-gray-100 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-48" />
                  <div className="h-2.5 bg-gray-100 rounded w-32" />
                </div>
                <div className="h-2.5 bg-gray-100 rounded w-20" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card px-5 py-16 text-center">
            <Building2 className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-500">
              {search || filter !== 'all' ? 'No customers match your filters' : 'No customers yet'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Customers are created when bookings are approved.
            </p>
          </div>
        ) : (
          <div className="card divide-y divide-gray-50">
            {filtered.map(c => (
              <div key={c.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/70 transition-colors group">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center
                               text-amber-700 text-xs font-bold shrink-0">
                  {getInitials(c.contact_name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {c.company_name || c.contact_name}
                    </p>
                    <span className={`badge ${statusColors[c.lead_status] || 'bg-gray-100 text-gray-500'}`}>
                      {statusLabels[c.lead_status] || c.lead_status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{c.contact_name}
                    {c.city ? ` · ${c.city}` : ''}
                  </p>
                </div>
                <div className="hidden md:flex items-center gap-6 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5" /> {c.vehicle_count} vehicle{c.vehicle_count !== 1 ? 's' : ''}
                  </span>
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" /> {c.job_count} job{c.job_count !== 1 ? 's' : ''}
                  </span>
                  {c.phone && (
                    <a href={`tel:${c.phone}`}
                      className="flex items-center gap-1 text-amber-600 hover:text-amber-700"
                      onClick={e => e.stopPropagation()}>
                      <Phone className="w-3.5 h-3.5" /> {c.phone}
                    </a>
                  )}
                  <span>{c.last_service ? `Last: ${c.last_service}` : 'No service yet'}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-400 transition-colors shrink-0" />
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
