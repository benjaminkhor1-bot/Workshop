'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/layout/Header'
import { Search, MapPin, Phone, Wrench, RefreshCw, UserPlus } from 'lucide-react'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'
import { getInitials } from '@/lib/utils'

interface Technician {
  id:              string
  name:            string
  phone:           string | null
  specialisations: string[]
  is_active:       boolean
  outlet_name:     string
  active_jobs:     number
  status:          'available' | 'busy' | 'off'
}

const statusColors = {
  available: 'bg-green-100 text-green-700',
  busy:      'bg-orange-100 text-orange-700',
  off:       'bg-gray-100 text-gray-500',
}
const statusLabels = { available: 'Available', busy: 'Busy', off: 'Off duty' }

export default function TechniciansPage() {
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState('')
  const [search,      setSearch]      = useState('')
  const [outletFilter, setOutletFilter] = useState('all')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const { data, error: err } = await supabase
        .from('technicians')
        .select(`
          id, name, phone, specialisations, is_active,
          outlet:outlet_id ( name ),
          active_jobs:jobs ( id )
        `)
        .eq('org_id', DEFAULT_ORG_ID)
        .order('name')

      if (err) throw err

      const mapped: Technician[] = (data || []).map((t: any) => {
        const activeJobCount = (t.active_jobs || []).length
        const status: Technician['status'] = !t.is_active
          ? 'off'
          : activeJobCount > 0 ? 'busy' : 'available'
        return {
          id:              t.id,
          name:            t.name,
          phone:           t.phone,
          specialisations: t.specialisations || [],
          is_active:       t.is_active,
          outlet_name:     (t.outlet as any)?.name || 'Unknown',
          active_jobs:     activeJobCount,
          status,
        }
      })
      setTechnicians(mapped)
    } catch (e: any) {
      setError(e.message || 'Failed to load technicians')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const outlets = Array.from(new Set(technicians.map(t => t.outlet_name)))

  const filtered = technicians.filter(t => {
    const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase())
    const matchOutlet = outletFilter === 'all' || t.outlet_name === outletFilter
    return matchSearch && matchOutlet
  })

  const summary = {
    total:     technicians.length,
    available: technicians.filter(t => t.status === 'available').length,
    busy:      technicians.filter(t => t.status === 'busy').length,
    off:       technicians.filter(t => t.status === 'off').length,
  }

  return (
    <div>
      <Header title="Technicians" />
      <div className="p-6 space-y-5 max-w-7xl">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Technicians</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {loading ? 'Loading...' : `${summary.total} total · ${summary.available} available · ${summary.busy} busy`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={loading}
              className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5" /> Add Technician
            </button>
          </div>
        </div>

        {/* Summary pills */}
        {!loading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total', value: summary.total,     color: 'bg-gray-50 text-gray-700' },
              { label: 'Available', value: summary.available, color: 'bg-green-50 text-green-700' },
              { label: 'Busy',      value: summary.busy,      color: 'bg-orange-50 text-orange-700' },
              { label: 'Off',       value: summary.off,       color: 'bg-gray-50 text-gray-400' },
            ].map(s => (
              <div key={s.label} className={`card p-3 text-center ${s.color}`}>
                <p className="text-2xl font-bold tabular-nums">{s.value}</p>
                <p className="text-xs font-medium mt-0.5 opacity-75">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {error && <div className="alert-red text-sm text-red-700">{error}</div>}

        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="input pl-9 text-sm" placeholder="Search technician..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-1.5">
            {['all', ...outlets].map(o => (
              <button key={o}
                onClick={() => setOutletFilter(o)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  outletFilter === o
                    ? 'bg-amber-500 text-white'
                    : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}>
                {o === 'all' ? 'All outlets' : o}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card p-4 animate-pulse space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3 bg-gray-100 rounded w-32" />
                    <div className="h-2.5 bg-gray-100 rounded w-24" />
                  </div>
                </div>
                <div className="h-2.5 bg-gray-100 rounded w-full" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card px-5 py-16 text-center">
            <Wrench className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-500">No technicians found</p>
            <p className="text-xs text-gray-400 mt-1">Add technicians to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(t => (
              <div key={t.id} className="card p-4 space-y-3 hover:border-gray-200 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center
                                 text-amber-700 text-xs font-bold shrink-0">
                    {getInitials(t.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{t.name}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" /> {t.outlet_name}
                    </p>
                  </div>
                  <span className={`badge ${statusColors[t.status]}`}>
                    {statusLabels[t.status]}
                  </span>
                </div>

                {t.specialisations.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {t.specialisations.slice(0, 4).map(s => (
                      <span key={s} className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded-md font-medium">
                        {s}
                      </span>
                    ))}
                    {t.specialisations.length > 4 && (
                      <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-400 rounded-md">
                        +{t.specialisations.length - 4}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-gray-50">
                  <span className="text-xs text-gray-400">
                    {t.active_jobs > 0
                      ? <span className="text-orange-600 font-semibold">{t.active_jobs} active job{t.active_jobs > 1 ? 's' : ''}</span>
                      : 'No active jobs'}
                  </span>
                  {t.phone && (
                    <a href={`tel:${t.phone}`}
                      className="flex items-center gap-1 text-xs text-amber-600 hover:text-amber-700">
                      <Phone className="w-3 h-3" /> {t.phone}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
