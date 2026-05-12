'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/layout/Header'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { format, addDays, startOfWeek, addWeeks, subWeeks } from 'date-fns'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'
import { JOB_STATUS_COLORS, JOB_STATUS_LABELS } from '@/types'

const DAY_START = 8
const DAY_END   = 20
const TOTAL_HRS = DAY_END - DAY_START
const SLOT_H    = 52
const HOURS     = Array.from({ length: TOTAL_HRS }, (_, i) => DAY_START + i)

const STATUS_COLORS: Record<string, string> = {
  pending:        '#9ca3af',
  confirmed:      '#3b82f6',
  in_progress:    '#f59e0b',
  awaiting_parts: '#a855f7',
  completed:      '#22c55e',
  invoiced:       '#6366f1',
  cancelled:      '#ef4444',
}

interface Tech  { id: string; name: string; outlet_name: string }
interface JobSlot {
  id: string; job_number: string; tech_id: string | null
  customer: string; plate: string; service: string
  startHour: number; duration: number; status: string; dayOffset: number
}

export default function SchedulePage() {
  const [weekBase,    setWeekBase]    = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [technicians, setTechnicians] = useState<Tech[]>([])
  const [jobs,        setJobs]        = useState<JobSlot[]>([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState('')

  const weekDays = Array.from({ length: 6 }, (_, i) => addDays(weekBase, i))

  async function load(base: Date) {
    setLoading(true)
    setError('')
    try {
      const weekEnd = addDays(base, 7)

      const [{ data: techData, error: techErr }, { data: jobData, error: jobErr }] = await Promise.all([
        supabase
          .from('technicians')
          .select('id, name, outlet:outlet_id(name)')
          .eq('org_id', DEFAULT_ORG_ID)
          .eq('is_active', true)
          .order('name'),

        supabase
          .from('jobs')
          .select(`
            id, job_number, status, scheduled_start, scheduled_end, description, technician_id,
            booking_request:booking_request_id ( contact_name, plate_number, lorry_type )
          `)
          .eq('org_id', DEFAULT_ORG_ID)
          .gte('scheduled_start', base.toISOString())
          .lt('scheduled_start',  weekEnd.toISOString())
          .not('status', 'in', '("cancelled")')
          .order('scheduled_start'),
      ])

      if (techErr) throw techErr
      if (jobErr)  throw jobErr

      setTechnicians((techData || []).map((t: any) => ({
        id:          t.id,
        name:        t.name,
        outlet_name: (t.outlet as any)?.name || 'Unknown',
      })))

      setJobs((jobData || []).map((j: any) => {
        const start   = new Date(j.scheduled_start)
        const startHour = start.getHours() + start.getMinutes() / 60
        const dayOffset = weekDays.findIndex(d => format(d, 'yyyy-MM-dd') === format(start, 'yyyy-MM-dd'))
        const endHour = j.scheduled_end
          ? new Date(j.scheduled_end).getHours() + new Date(j.scheduled_end).getMinutes() / 60
          : startHour + 2
        const br = j.booking_request as any
        return {
          id:         j.id,
          job_number: j.job_number,
          tech_id:    j.technician_id,
          customer:   br?.contact_name || 'Unknown',
          plate:      br?.plate_number || '—',
          service:    j.description || 'Service',
          startHour,
          duration:   Math.max(1, endHour - startHour),
          status:     j.status,
          dayOffset:  dayOffset >= 0 ? dayOffset : 0,
        }
      }))
    } catch (e: any) {
      setError(e.message || 'Failed to load schedule')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(weekBase) }, [weekBase])

  function prevWeek() { setWeekBase(w => subWeeks(w, 1)) }
  function nextWeek() { setWeekBase(w => addWeeks(w, 1)) }

  const isCurrentWeek = format(weekBase, 'yyyy-MM-dd') === format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')

  return (
    <div>
      <Header title="Schedule" />
      <div className="p-6 space-y-4 max-w-full">

        {/* Week nav */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Schedule</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {format(weekBase, 'd MMM')} – {format(addDays(weekBase, 5), 'd MMM yyyy')}
              {isCurrentWeek && <span className="ml-2 badge bg-amber-100 text-amber-700">This week</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => load(weekBase)} disabled={loading}
              className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={prevWeek} className="btn-secondary py-2 px-3">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setWeekBase(startOfWeek(new Date(), { weekStartsOn: 1 }))}
              className="btn-secondary py-1.5 px-3 text-xs">Today</button>
            <button onClick={nextWeek} className="btn-secondary py-2 px-3">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && <div className="alert-red text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="card p-8 text-center animate-pulse">
            <div className="h-4 bg-gray-100 rounded w-48 mx-auto mb-3" />
            <div className="h-3 bg-gray-100 rounded w-32 mx-auto" />
          </div>
        ) : technicians.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-sm font-semibold text-gray-500">No active technicians found.</p>
          </div>
        ) : (
          <div className="card overflow-auto">
            <div style={{ minWidth: 900 }}>

              {/* Header row */}
              <div className="flex border-b border-gray-100">
                <div className="w-28 shrink-0 border-r border-gray-100 px-3 py-3">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Technician</p>
                </div>
                {weekDays.map((d, i) => {
                  const isToday = format(d, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
                  return (
                    <div key={i} className={`flex-1 px-2 py-3 text-center border-r border-gray-100 last:border-r-0 ${isToday ? 'bg-amber-50/60' : ''}`}>
                      <p className={`text-xs font-semibold ${isToday ? 'text-amber-600' : 'text-gray-600'}`}>
                        {format(d, 'EEE')}
                      </p>
                      <p className={`text-[11px] mt-0.5 ${isToday ? 'text-amber-500' : 'text-gray-400'}`}>
                        {format(d, 'd MMM')}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Technician rows */}
              {technicians.map(tech => {
                const techJobs = jobs.filter(j => j.tech_id === tech.id)
                return (
                  <div key={tech.id} className="flex border-b border-gray-50 last:border-b-0" style={{ height: SLOT_H * 2 + 16 }}>
                    <div className="w-28 shrink-0 border-r border-gray-100 px-3 py-3">
                      <p className="text-xs font-semibold text-gray-800 leading-tight">{tech.name}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{tech.outlet_name}</p>
                    </div>
                    {weekDays.map((_, dayIdx) => {
                      const dayJobs = techJobs.filter(j => j.dayOffset === dayIdx)
                      const isToday = format(weekDays[dayIdx], 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
                      return (
                        <div key={dayIdx}
                          className={`flex-1 border-r border-gray-100 last:border-r-0 p-1.5 relative overflow-hidden
                            ${isToday ? 'bg-amber-50/40' : ''}`}>
                          {dayJobs.length === 0 ? (
                            <div className="w-full h-full flex items-center justify-center">
                              <span className="text-[10px] text-gray-200">—</span>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {dayJobs.slice(0, 2).map(job => (
                                <div key={job.id}
                                  className="rounded-md px-2 py-1.5 text-white text-[10px] leading-tight cursor-pointer hover:opacity-90 transition-opacity"
                                  style={{ background: STATUS_COLORS[job.status] || '#6b7280' }}
                                  title={`${job.customer} · ${job.plate} · ${JOB_STATUS_LABELS[job.status as keyof typeof JOB_STATUS_LABELS] || job.status}`}>
                                  <p className="font-semibold truncate">{job.plate}</p>
                                  <p className="opacity-80 truncate">{job.service}</p>
                                </div>
                              ))}
                              {dayJobs.length > 2 && (
                                <p className="text-[10px] text-gray-400 px-1">+{dayJobs.length - 2} more</p>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}

              {/* Unassigned jobs */}
              {jobs.filter(j => !j.tech_id).length > 0 && (
                <div className="flex border-t-2 border-dashed border-gray-200">
                  <div className="w-28 shrink-0 border-r border-gray-100 px-3 py-3">
                    <p className="text-xs font-semibold text-red-500">Unassigned</p>
                  </div>
                  {weekDays.map((_, dayIdx) => {
                    const dayJobs = jobs.filter(j => !j.tech_id && j.dayOffset === dayIdx)
                    return (
                      <div key={dayIdx} className="flex-1 border-r border-gray-100 last:border-r-0 p-1.5 min-h-[48px]">
                        {dayJobs.map(job => (
                          <div key={job.id}
                            className="rounded-md px-2 py-1.5 bg-red-100 text-red-700 text-[10px] leading-tight mb-1">
                            <p className="font-semibold truncate">{job.plate}</p>
                            <p className="opacity-80 truncate">{job.service}</p>
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </div>
              )}

            </div>
          </div>
        )}

        {/* Legend */}
        <div className="flex items-center gap-4 flex-wrap">
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <span key={status} className="flex items-center gap-1.5 text-[11px] text-gray-500">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: color }} />
              {JOB_STATUS_LABELS[status as keyof typeof JOB_STATUS_LABELS] || status}
            </span>
          ))}
        </div>

      </div>
    </div>
  )
}
