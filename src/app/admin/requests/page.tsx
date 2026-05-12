'use client'

import { useState, useEffect, useCallback } from 'react'
import Header from '@/components/layout/Header'
import {
  CheckCircle2, XCircle, MessageCircle, Clock, Building2,
  Phone, Car, CalendarDays, MapPin, ChevronDown, ChevronUp,
  InboxIcon, AlertCircle, RefreshCw, ClipboardList
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'
import Link from 'next/link'
import { toast } from 'sonner'

type RequestStatus = 'pending' | 'approved' | 'rejected'

interface BookingRequest {
  id:               string
  contact_name:     string
  company_name:     string | null
  phone:            string
  email:            string | null
  plate_number:     string
  lorry_type:       string
  issue_desc:       string
  preferred_date:   string
  outlet_pref:      string
  source:           string | null
  status:           RequestStatus
  rejection_reason: string | null
  job_id:           string | null
  created_at:       string
}

// Outlet UUID map (matches Supabase outlets table)
const OUTLET_IDS: Record<string, string> = {
  main:   '16d758f1-93df-40ab-b2f9-f6838d5e1156',
  branch: '86d7a1dc-7ca2-445f-acb6-e550ff6fc79c',
}
const OUTLET_LABELS: Record<string, string> = {
  main:   'Bukit Mertajam Main',
  branch: 'Penang Branch',
}

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 3600)  return `${Math.round(diff / 60)}m ago`
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`
  return `${Math.round(diff / 86400)}d ago`
}

function buildWhatsApp(r: BookingRequest, type: 'approved' | 'rejected', jobNumber?: string, reason?: string) {
  const date = r.preferred_date
    ? new Date(r.preferred_date).toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' })
    : 'TBC'
  const outlet = OUTLET_LABELS[r.outlet_pref] || r.outlet_pref

  if (type === 'approved') {
    return encodeURIComponent(
      `Hi ${r.contact_name}! Your service booking for *${r.plate_number}* (${r.lorry_type}) has been *confirmed* ✅\n\n` +
      `Job No: *${jobNumber || 'TBC'}*\n` +
      `Date: ${date}\n` +
      `Outlet: ${outlet}\n\n` +
      `Please bring your lorry in at 8:00 AM. Our team will be ready for you.\n\n` +
      `Questions? Just reply here. — Lean Sheng Trucks`
    )
  }
  return encodeURIComponent(
    `Hi ${r.contact_name}, unfortunately we are unable to accommodate your booking for *${r.plate_number}* on ${date}.\n\n` +
    `Reason: ${reason || 'Fully booked on that date'}\n\n` +
    `Please call us to reschedule: +60 12-345 6789 — Lean Sheng Trucks`
  )
}

// ── RequestCard ──────────────────────────────────────────────
function RequestCard({ req, onStatusChange }: {
  req: BookingRequest
  onStatusChange: (id: string, status: RequestStatus, jobId?: string, jobNumber?: string) => void
}) {
  const [expanded,      setExpanded]     = useState(false)
  const [loading,       setLoading]      = useState(false)
  const [rejecting,     setRejecting]    = useState(false)
  const [rejectReason,  setRejectReason] = useState('')
  const [jobNumber,     setJobNumber]    = useState<string | undefined>()
  const [error,         setError]        = useState('')

  async function handleApprove() {
    setLoading(true)
    setError('')
    try {
      const outletId = OUTLET_IDS[req.outlet_pref] || null
      const scheduledStart = req.preferred_date ? `${req.preferred_date}T08:00:00+08:00` : null

      // 1. Create job
      const { data: job, error: jobErr } = await supabase
        .from('jobs')
        .insert({
          org_id:             DEFAULT_ORG_ID,
          booking_request_id: req.id,
          outlet_id:          outletId,
          description:        req.issue_desc,
          status:             'confirmed',
          priority:           'normal',
          scheduled_start:    scheduledStart,
        })
        .select('id, job_number')
        .single()

      if (jobErr) throw jobErr

      // 2. Update booking_request
      const { error: reqErr } = await supabase
        .from('booking_requests')
        .update({ status: 'approved', job_id: job.id, reviewed_at: new Date().toISOString() })
        .eq('id', req.id)

      if (reqErr) throw reqErr

      setJobNumber(job.job_number)
      onStatusChange(req.id, 'approved', job.id, job.job_number)
      toast.success(`Job ${job.job_number} created — booking approved!`)
    } catch (e: any) {
      setError(e.message || 'Failed to approve request')
      toast.error(e.message || 'Failed to approve request')
    } finally {
      setLoading(false)
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) { setError('Please enter a reason for rejection.'); return }
    setLoading(true)
    setError('')
    try {
      const { error: reqErr } = await supabase
        .from('booking_requests')
        .update({
          status:           'rejected',
          rejection_reason: rejectReason.trim(),
          reviewed_at:      new Date().toISOString(),
        })
        .eq('id', req.id)

      if (reqErr) throw reqErr
      onStatusChange(req.id, 'rejected')
      toast.success('Booking rejected and customer notified')
    } catch (e: any) {
      setError(e.message || 'Failed to reject request')
      toast.error(e.message || 'Failed to reject request')
    } finally {
      setLoading(false)
      setRejecting(false)
    }
  }

  const statusBadge =
    req.status === 'pending'  ? 'badge bg-yellow-100 text-yellow-800' :
    req.status === 'approved' ? 'badge bg-green-100 text-green-800'   :
                                'badge bg-red-100 text-red-700'

  return (
    <div className={cn('card overflow-hidden transition-all', expanded && 'ring-1 ring-amber-200')}>
      {/* Header row */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-start gap-4 px-5 py-4 hover:bg-gray-50/60 transition-colors text-left"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={statusBadge}>
              {req.status === 'pending' ? 'Pending Review' : req.status === 'approved' ? 'Approved' : 'Rejected'}
            </span>
            {req.job_id && (
              <span className="badge bg-blue-50 text-blue-700">Job created</span>
            )}
            <span className="text-[11px] text-gray-400">{timeAgo(req.created_at)}</span>
          </div>
          <p className="text-sm font-semibold text-gray-900 mt-1">
            {req.contact_name}{req.company_name ? ` · ${req.company_name}` : ''}
          </p>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Car className="w-3 h-3" /> {req.plate_number} ({req.lorry_type})
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <CalendarDays className="w-3 h-3" /> {req.preferred_date || '—'}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="w-3 h-3" /> {OUTLET_LABELS[req.outlet_pref] || req.outlet_pref}
            </span>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0 mt-1" />}
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-4">

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-0.5">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Phone</p>
              <p className="text-sm text-gray-800 font-medium flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-gray-400" /> {req.phone}
              </p>
            </div>
            {req.email && (
              <div className="space-y-0.5">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Email</p>
                <p className="text-sm text-gray-800 truncate">{req.email}</p>
              </div>
            )}
            {req.source && (
              <div className="space-y-0.5">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Source</p>
                <p className="text-sm text-gray-600">{req.source}</p>
              </div>
            )}
          </div>

          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Issue Reported</p>
            <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-lg px-3 py-2.5">{req.issue_desc}</p>
          </div>

          {req.rejection_reason && (
            <div className="bg-red-50 rounded-lg px-3 py-2.5">
              <p className="text-xs font-semibold text-red-700 mb-1">Rejection reason</p>
              <p className="text-sm text-red-600">{req.rejection_reason}</p>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Actions */}
          {req.status === 'pending' && (
            <div className="space-y-3">
              {!rejecting ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleApprove}
                    disabled={loading}
                    className="btn-primary flex-1 justify-center py-2"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                        </svg>
                        Creating job...
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Create Job</span>
                    )}
                  </button>
                  <button
                    onClick={() => setRejecting(true)}
                    disabled={loading}
                    className="btn-danger py-2 px-4"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    className="input resize-none text-sm"
                    rows={2}
                    placeholder="Reason for rejection (required)..."
                    value={rejectReason}
                    onChange={e => { setRejectReason(e.target.value); setError('') }}
                  />
                  <div className="flex gap-2">
                    <button onClick={handleReject} disabled={loading} className="btn-danger flex-1 justify-center py-2 text-sm">
                      {loading ? 'Rejecting...' : 'Confirm Rejection'}
                    </button>
                    <button onClick={() => { setRejecting(false); setError('') }} className="btn-secondary py-2 px-4 text-sm">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WhatsApp CTA after decision */}
          {(req.status === 'approved' || req.status === 'rejected') && (
            <div className="flex items-center gap-2 pt-1">
              <a
                href={`https://wa.me/60${req.phone.replace(/\D/g, '').replace(/^0/, '')}?text=${buildWhatsApp(req, req.status === 'approved' ? 'approved' : 'rejected', jobNumber, req.rejection_reason || undefined)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp flex-1 justify-center py-2 text-sm"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Send WhatsApp {req.status === 'approved' ? 'Confirmation' : 'Rejection'}
              </a>
              {req.job_id && (
                <Link href={`/bookings/${req.job_id}`} className="btn-secondary py-2 px-4 text-sm flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5" /> View Job
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────
type TabKey = 'pending' | 'approved' | 'rejected' | 'all'

export default function RequestsPage() {
  const [requests,    setRequests]    = useState<BookingRequest[]>([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState('')
  const [activeTab,   setActiveTab]   = useState<TabKey>('pending')
  const [refreshKey,  setRefreshKey]  = useState(0)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data, error: err } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('org_id', DEFAULT_ORG_ID)
        .order('created_at', { ascending: false })

      if (err) throw err
      setRequests((data as BookingRequest[]) || [])
    } catch (e: any) {
      setError(e.message || 'Failed to load requests')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadRequests() }, [loadRequests, refreshKey])

  function handleStatusChange(id: string, status: RequestStatus, jobId?: string, jobNumber?: string) {
    setRequests(prev => prev.map(r =>
      r.id === id ? { ...r, status, job_id: jobId || r.job_id } : r
    ))
  }

  const counts = {
    pending:  requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length,
    all:      requests.length,
  }

  const filtered = activeTab === 'all' ? requests : requests.filter(r => r.status === activeTab)

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'pending',  label: 'Pending'  },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'all',      label: 'All'      },
  ]

  return (
    <div>
      <Header title="Booking Requests" />
      <div className="p-6 max-w-3xl space-y-5">

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5',
                activeTab === tab.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {tab.label}
              {counts[tab.key] > 0 && (
                <span className={cn(
                  'text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none',
                  tab.key === 'pending' && activeTab !== 'pending'
                    ? 'bg-amber-500 text-white'
                    : 'bg-gray-200 text-gray-600'
                )}>
                  {counts[tab.key]}
                </span>
              )}
            </button>
          ))}
          <button
            onClick={() => setRefreshKey(k => k + 1)}
            className="ml-2 p-1.5 rounded-lg hover:bg-white text-gray-400 hover:text-gray-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <svg className="animate-spin w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Loading requests...
          </div>
        ) : error ? (
          <div className="alert-red">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <InboxIcon className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-500">
              {activeTab === 'pending' ? 'No pending requests' : `No ${activeTab} requests`}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {activeTab === 'pending' ? "You're all caught up." : 'Nothing here yet.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(req => (
              <RequestCard key={req.id} req={req} onStatusChange={handleStatusChange} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
