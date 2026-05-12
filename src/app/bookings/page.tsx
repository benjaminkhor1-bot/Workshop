'use client'

import { useState, useEffect, useCallback } from 'react'
import Header from '@/components/layout/Header'
import {
  ClipboardList, AlertCircle, RefreshCw, Search,
  ArrowRight, Filter
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'
import { JOB_STATUS_COLORS, JOB_STATUS_LABELS, PRIORITY_COLORS, type JobStatus } from '@/types'
import Link from 'next/link'

interface JobRow {
  id:              string
  job_number:      string
  status:          JobStatus
  priority:        string
  description:     string | null
  scheduled_start: string | null
  created_at:      string
  technician:      { name: string } | null
  outlet:          { name: string } | null
  // flat fields from booking_request via join not available — use description for now
  // We store plate/lorry in description field from booking form
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-MY', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  })
}

const STATUS_TABS: { key: JobStatus | 'all'; label: string }[] = [
  { key: 'all',            label: 'All Jobs'     },
  { key: 'confirmed',      label: 'Confirmed'    },
  { key: 'in_progress',    label: 'In Progress'  },
  { key: 'awaiting_parts', label: 'Awaiting'     },
  { key: 'completed',      label: 'Completed'    },
]

export default function BookingsPage() {
  const [jobs,       setJobs]       = useState<JobRow[]>([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [activeTab,  setActiveTab]  = useState<JobStatus | 'all'>('all')
  const [search,     setSearch]     = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const loadJobs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data, error: err } = await supabase
        .from('jobs')
        .select(`
          id, job_number, status, priority, description,
          scheduled_start, created_at,
          technician:technician_id ( name ),
          outlet:outlet_id ( name )
        `)
        .eq('org_id', DEFAULT_ORG_ID)
        .order('created_at', { ascending: false })
        .limit(200)

      if (err) throw err
      setJobs((data as any[]) || [])
    } catch (e: any) {
      setError(e.message || 'Failed to load jobs')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadJobs() }, [loadJobs, refreshKey])

  const filtered = jobs
    .filter(j => activeTab === 'all' || j.status === activeTab)
    .filter(j => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        j.job_number?.toLowerCase().includes(q) ||
        j.description?.toLowerCase().includes(q) ||
        j.technician?.name?.toLowerCase().includes(q) ||
        j.outlet?.name?.toLowerCase().includes(q)
      )
    })

  const counts = STATUS_TABS.reduce((acc, t) => {
    acc[t.key] = t.key === 'all' ? jobs.length : jobs.filter(j => j.status === t.key).length
    return acc
  }, {} as Record<string, number>)

  return (
    <div>
      <Header title="Jobs" />
      <div className="p-6 max-w-5xl space-y-5">

        {/* Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 border border-gray-200 bg-white w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <input
              className="bg-transparent text-sm text-gray-700 placeholder:text-gray-400 outline-none w-full"
              placeholder="Search jobs..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => setRefreshKey(k => k + 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-400 hover:text-gray-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <div className="ml-auto text-xs text-gray-400">
            {jobs.length} job{jobs.length !== 1 ? 's' : ''} total
          </div>
        </div>

        {/* Status tabs */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit flex-wrap">
          {STATUS_TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5',
                activeTab === tab.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {tab.label}
              {counts[tab.key] > 0 && (
                <span className="text-[10px] font-bold bg-gray-200 text-gray-600 rounded-full px-1.5 py-0.5 leading-none">
                  {counts[tab.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <svg className="animate-spin w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Loading jobs...
          </div>
        ) : error ? (
          <div className="alert-red">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <ClipboardList className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-500">
              {jobs.length === 0 ? 'No jobs yet' : 'No jobs match your filter'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {jobs.length === 0
                ? 'Approve a booking request to create the first job.'
                : 'Try a different tab or clear your search.'}
            </p>
            {jobs.length === 0 && (
              <Link href="/admin/requests" className="btn-primary mt-4 inline-flex text-sm py-1.5 px-4">
                Go to Requests
              </Link>
            )}
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="th">Job #</th>
                  <th className="th">Status</th>
                  <th className="th">Description</th>
                  <th className="th">Technician</th>
                  <th className="th">Outlet</th>
                  <th className="th">Scheduled</th>
                  <th className="th w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(job => (
                  <tr key={job.id} className="hover:bg-gray-50/70 transition-colors group">
                    <td className="td">
                      <span className="text-[11px] font-mono text-gray-500 tracking-wide">{job.job_number || '—'}</span>
                    </td>
                    <td className="td">
                      <span className={cn('badge', JOB_STATUS_COLORS[job.status])}>
                        {JOB_STATUS_LABELS[job.status]}
                      </span>
                    </td>
                    <td className="td max-w-xs">
                      <p className="text-sm text-gray-700 truncate">{job.description || '—'}</p>
                    </td>
                    <td className="td">
                      <span className={cn('text-sm', job.technician ? 'text-gray-700' : 'text-red-500 font-medium')}>
                        {job.technician?.name || 'Unassigned'}
                      </span>
                    </td>
                    <td className="td">
                      <span className="text-sm text-gray-600">{job.outlet?.name || '—'}</span>
                    </td>
                    <td className="td">
                      <span className="text-sm text-gray-600">{formatDate(job.scheduled_start)}</span>
                    </td>
                    <td className="td">
                      <Link href={`/bookings/${job.id}`} className="text-gray-300 group-hover:text-amber-500 transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
