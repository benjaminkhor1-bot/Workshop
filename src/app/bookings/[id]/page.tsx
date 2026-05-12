'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/layout/Header'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft, CheckCircle2, Clock, Wrench, MapPin,
  CalendarDays, AlertCircle, Save, User, ChevronRight,
  MessageCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'
import {
  JOB_STATUS_COLORS, JOB_STATUS_LABELS, PRIORITY_COLORS,
  type JobStatus, type JobPriority
} from '@/types'
import Link from 'next/link'
import { toast } from 'sonner'

interface Technician { id: string; name: string; outlet_id: string; specialisations: string[] }
interface Outlet     { id: string; name: string }

interface JobDetail {
  id:                 string
  job_number:         string
  status:             JobStatus
  priority:           JobPriority
  description:        string | null
  internal_notes:     string | null
  scheduled_start:    string | null
  actual_start:       string | null
  actual_end:         string | null
  created_at:         string
  updated_at:         string
  booking_request_id: string | null
  technician_id:      string | null
  outlet_id:          string | null
  technician:         { id: string; name: string } | null
  outlet:             { id: string; name: string } | null
  booking_request:    {
    contact_name: string; company_name: string | null
    phone: string; plate_number: string; lorry_type: string
    preferred_date: string; issue_desc: string
  } | null
}

// Status flow — what the next valid status is
const STATUS_FLOW: Partial<Record<JobStatus, JobStatus>> = {
  confirmed:      'in_progress',
  in_progress:    'awaiting_parts',
  awaiting_parts: 'in_progress',
  // completed and invoiced are terminal — handled via explicit button
}
const STATUS_FLOW_LABELS: Partial<Record<JobStatus, string>> = {
  confirmed:      'Start Job',
  in_progress:    'Mark Awaiting Parts',
  awaiting_parts: 'Resume Job',
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-MY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function formatShort(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-MY', {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}

export default function JobDetailPage() {
  const { id }   = useParams<{ id: string }>()
  const router   = useRouter()

  const [job,          setJob]          = useState<JobDetail | null>(null)
  const [technicians,  setTechnicians]  = useState<Technician[]>([])
  const [loading,      setLoading]      = useState(true)
  const [saving,       setSaving]       = useState(false)
  const [error,        setError]        = useState('')
  const [notes,        setNotes]        = useState('')
  const [selectedTech, setSelectedTech] = useState<string>('')
  const [dirty,        setDirty]        = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [{ data: jobData, error: jobErr }, { data: techData }] = await Promise.all([
          supabase
            .from('jobs')
            .select(`
              id, job_number, status, priority, description, internal_notes,
              scheduled_start, actual_start, actual_end, created_at, updated_at,
              booking_request_id, technician_id, outlet_id,
              technician:technician_id ( id, name ),
              outlet:outlet_id ( id, name ),
              booking_request:booking_request_id (
                contact_name, company_name, phone, plate_number,
                lorry_type, preferred_date, issue_desc
              )
            `)
            .eq('id', id)
            .single(),
          supabase
            .from('technicians')
            .select('id, name, outlet_id, specialisations')
            .eq('org_id', DEFAULT_ORG_ID)
            .eq('is_active', true)
            .order('name'),
        ])

        if (jobErr) throw jobErr
        const j = jobData as unknown as JobDetail
        setJob(j)
        setNotes(j.internal_notes || '')
        setSelectedTech(j.technician_id || '')
        setTechnicians((techData as Technician[]) || [])
      } catch (e: any) {
        setError(e.message || 'Failed to load job')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  async function saveChanges() {
    if (!job) return
    setSaving(true)
    setError('')
    try {
      const { error: err } = await supabase
        .from('jobs')
        .update({
          internal_notes: notes.trim() || null,
          technician_id:  selectedTech || null,
        })
        .eq('id', job.id)

      if (err) throw err
      const tech = technicians.find(t => t.id === selectedTech)
      setJob(prev => prev ? {
        ...prev,
        internal_notes: notes.trim() || null,
        technician_id:  selectedTech || null,
        technician:     tech ? { id: tech.id, name: tech.name } : null,
      } : prev)
      setDirty(false)
      toast.success('Changes saved')
    } catch (e: any) {
      setError(e.message || 'Failed to save')
      toast.error(e.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function updateStatus(newStatus: JobStatus) {
    if (!job) return
    setSaving(true)
    setError('')
    try {
      const extra: Record<string, string> = {}
      if (newStatus === 'in_progress' && !job.actual_start) extra.actual_start = new Date().toISOString()
      if (newStatus === 'completed')                         extra.actual_end   = new Date().toISOString()

      const { error: err } = await supabase
        .from('jobs')
        .update({ status: newStatus, ...extra })
        .eq('id', job.id)

      if (err) throw err
      setJob(prev => prev ? { ...prev, status: newStatus, ...extra } : prev)
      toast.success(`Status updated to ${JOB_STATUS_LABELS[newStatus]}`)
    } catch (e: any) {
      setError(e.message || 'Failed to update status')
      toast.error(e.message || 'Failed to update status')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div>
        <Header />
        <div className="flex items-center justify-center py-24 text-gray-400">
          <svg className="animate-spin w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
          Loading job...
        </div>
      </div>
    )
  }

  if (!job) {
    return (
      <div>
        <Header />
        <div className="p-6">
          <div className="alert-red"><AlertCircle className="w-4 h-4 text-red-500" /><p className="text-sm text-red-700">{error || 'Job not found'}</p></div>
          <Link href="/bookings" className="btn-secondary mt-4 inline-flex"><ArrowLeft className="w-4 h-4" /> Back to Jobs</Link>
        </div>
      </div>
    )
  }

  const br = job.booking_request
  const nextStatus = STATUS_FLOW[job.status]
  const nextLabel  = STATUS_FLOW_LABELS[job.status]

  const waText = br
    ? encodeURIComponent(
        `Hi ${br.contact_name}! Update on your lorry *${br.plate_number}*:\n\n` +
        `Job *${job.job_number}* is now *${JOB_STATUS_LABELS[job.status]}*.\n\n` +
        `Lean Sheng Trucks — any questions, just reply here.`
      )
    : ''

  return (
    <div>
      <Header title={job.job_number} />
      <div className="p-6 max-w-4xl space-y-5">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Link href="/bookings" className="hover:text-gray-600 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Jobs
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-mono text-gray-600">{job.job_number}</span>
        </div>

        {error && (
          <div className="alert-red">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Status bar + actions */}
        <div className="card px-5 py-4 flex items-center gap-4 flex-wrap">
          <div>
            <span className={cn('badge text-sm px-3 py-1', JOB_STATUS_COLORS[job.status])}>
              {JOB_STATUS_LABELS[job.status]}
            </span>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-2 flex-wrap">
            {/* Next-status flow button */}
            {nextStatus && nextLabel && job.status !== 'completed' && job.status !== 'invoiced' && (
              <button
                onClick={() => updateStatus(nextStatus)}
                disabled={saving}
                className="btn-primary py-1.5 px-4 text-sm"
              >
                {nextLabel}
              </button>
            )}
            {/* Mark complete */}
            {(job.status === 'in_progress' || job.status === 'awaiting_parts') && (
              <button
                onClick={() => updateStatus('completed')}
                disabled={saving}
                className="btn-secondary py-1.5 px-4 text-sm flex items-center gap-1.5 text-green-700 border-green-200 hover:bg-green-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
              </button>
            )}
            {/* Invoice */}
            {job.status === 'completed' && (
              <button
                onClick={() => updateStatus('invoiced')}
                disabled={saving}
                className="btn-primary py-1.5 px-4 text-sm"
              >
                Mark Invoiced
              </button>
            )}
            {/* WhatsApp update */}
            {br && (
              <a
                href={`https://wa.me/60${br.phone.replace(/\D/g,'').replace(/^0/,'')}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp py-1.5 px-4 text-sm"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Update Customer
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Left — job info */}
          <div className="lg:col-span-2 space-y-5">

            {/* Customer + vehicle */}
            {br && (
              <div className="card p-5 space-y-4">
                <p className="section-label">Customer &amp; Vehicle</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Contact</p>
                    <p className="text-sm font-semibold text-gray-900">{br.contact_name}</p>
                    {br.company_name && <p className="text-xs text-gray-500">{br.company_name}</p>}
                    <a href={`tel:${br.phone}`} className="text-xs text-brand-600 font-medium mt-0.5 block">{br.phone}</a>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Vehicle</p>
                    <p className="text-sm font-semibold text-gray-900 font-mono">{br.plate_number}</p>
                    <p className="text-xs text-gray-500">{br.lorry_type}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Reported Issue</p>
                  <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-lg px-3 py-2.5">{br.issue_desc}</p>
                </div>
              </div>
            )}

            {/* Internal notes */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="section-label">Workshop Notes</p>
                {dirty && (
                  <button
                    onClick={saveChanges}
                    disabled={saving}
                    className="btn-primary py-1 px-3 text-xs flex items-center gap-1.5"
                  >
                    <Save className="w-3 h-3" />
                    {saving ? 'Saving...' : 'Save Notes'}
                  </button>
                )}
              </div>
              <textarea
                className="input resize-none text-sm"
                rows={5}
                placeholder="Add workshop notes, findings, parts needed, inspection results..."
                value={notes}
                onChange={e => { setNotes(e.target.value); setDirty(true) }}
              />
            </div>
          </div>

          {/* Right — sidebar details */}
          <div className="space-y-4">

            {/* Assignment */}
            <div className="card p-4 space-y-3">
              <p className="section-label">Assignment</p>
              <div>
                <label className="label-normal flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-gray-400" /> Technician
                </label>
                <select
                  className="input"
                  value={selectedTech}
                  onChange={e => { setSelectedTech(e.target.value); setDirty(true) }}
                >
                  <option value="">— Unassigned —</option>
                  {technicians.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-normal flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" /> Outlet
                </label>
                <p className="text-sm text-gray-700 mt-1">{job.outlet?.name || '—'}</p>
              </div>
              {dirty && (
                <button
                  onClick={saveChanges}
                  disabled={saving}
                  className="btn-primary w-full justify-center py-2 text-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </div>

            {/* Timeline */}
            <div className="card p-4 space-y-3">
              <p className="section-label">Timeline</p>
              <div className="space-y-2.5">
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Created</p>
                    <p className="text-xs text-gray-700">{formatShort(job.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CalendarDays className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Scheduled</p>
                    <p className="text-xs text-gray-700">{formatShort(job.scheduled_start)}</p>
                  </div>
                </div>
                {job.actual_start && (
                  <div className="flex items-start gap-2">
                    <Wrench className="w-3.5 h-3.5 text-orange-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Started</p>
                      <p className="text-xs text-gray-700">{formatShort(job.actual_start)}</p>
                    </div>
                  </div>
                )}
                {job.actual_end && (
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Completed</p>
                      <p className="text-xs text-gray-700">{formatShort(job.actual_end)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
