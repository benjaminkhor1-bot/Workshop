import Header from '@/components/layout/Header'
import {
  ClipboardList, CheckCircle2, Clock, AlertTriangle,
  ArrowRight, Calendar, AlertCircle, InboxIcon, Users
} from 'lucide-react'
import Link from 'next/link'
import { JOB_STATUS_COLORS, JOB_STATUS_LABELS } from '@/types'
import DashboardCharts from '@/components/DashboardCharts'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

const ORG_ID = process.env.NEXT_PUBLIC_ORG_ID!
const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPA_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default async function DashboardPage() {
  const cookieStore = await cookies()
  const supabase = createServerClient(SUPA_URL, SUPA_KEY, {
    cookies: { getAll() { return cookieStore.getAll() }, setAll() {} },
  })

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayISO = today.toISOString()

  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowISO = tomorrow.toISOString()

  const displayDate = new Date().toLocaleDateString('en-MY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })

  // ── Parallel queries ─────────────────────────────────────
  const [
    { data: allJobs },
    { data: todayJobs },
    { data: pendingRequests },
    { data: technicians },
    { data: upcomingFollowups },
  ] = await Promise.all([
    // Active jobs
    supabase
      .from('jobs')
      .select('id, job_number, status, priority, scheduled_start, technician_id, description, outlet_id, technician:technician_id(name), outlet:outlet_id(name)')
      .eq('org_id', ORG_ID)
      .not('status', 'in', '("completed","invoiced","cancelled")'),

    // Today's jobs (scheduled today)
    supabase
      .from('jobs')
      .select('id, job_number, status, priority, description, scheduled_start, technician:technician_id(name)')
      .eq('org_id', ORG_ID)
      .gte('scheduled_start', todayISO)
      .lt('scheduled_start', tomorrowISO)
      .order('scheduled_start'),

    // Pending booking requests
    supabase
      .from('booking_requests')
      .select('id, contact_name, plate_number, preferred_date, outlet_pref, created_at')
      .eq('org_id', ORG_ID)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),

    // Technicians with today's job load
    supabase
      .from('technicians')
      .select('id, name, outlet_id, outlet:outlet_id(name), is_active')
      .eq('org_id', ORG_ID)
      .eq('is_active', true),

    // Upcoming follow-ups (next 7 days)
    supabase
      .from('followups')
      .select('id, title, scheduled_date, status, customer:customer_id(contact_name, company_name)')
      .eq('org_id', ORG_ID)
      .eq('status', 'pending')
      .lte('scheduled_date', new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0])
      .order('scheduled_date')
      .limit(5),
  ])

  const jobs         = allJobs         || []
  const todaysJobs   = todayJobs        || []
  const pending      = pendingRequests  || []
  const techs        = technicians      || []
  const followups    = upcomingFollowups || []

  // Overdue = past scheduled date, not completed
  const overdueJobs = jobs.filter(j => {
    if (!j.scheduled_start) return false
    return new Date(j.scheduled_start) < today
  })

  // Stats
  const activeCount    = jobs.length
  const completedToday = 0 // would need actual_end query — placeholder
  const pendingReview  = jobs.filter(j => j.status === 'pending').length
  const overdueCount   = overdueJobs.length

  const stats = [
    { label: 'Active Jobs',     value: String(activeCount),   sub: `${overdueCount} overdue`,       icon: ClipboardList, accent: '#3b82f6', bg: 'bg-blue-50',  color: 'text-blue-600'  },
    { label: 'Today Scheduled', value: String(todaysJobs.length), sub: 'Confirmed for today',        icon: CheckCircle2,  accent: '#22c55e', bg: 'bg-green-50', color: 'text-green-600' },
    { label: 'Pending Review',  value: String(pendingReview),  sub: 'Needs assignment',              icon: Clock,         accent: '#f59e0b', bg: 'bg-amber-50', color: 'text-amber-600' },
    { label: 'Overdue',         value: String(overdueCount),   sub: overdueCount > 0 ? 'Action required' : 'All on track', icon: AlertTriangle, accent: '#ef4444', bg: 'bg-red-50', color: 'text-red-600' },
  ]

  // Outlet load summary
  const outletIds = Array.from(new Set(techs.map((t: any) => t.outlet_id).filter(Boolean)))
  const outletSummary = outletIds.map(outletId => {
    const outletTechs = techs.filter(t => t.outlet_id === outletId)
    const outletName  = (outletTechs[0]?.outlet as any)?.name || 'Unknown'
    const busyTechs   = outletTechs.filter(t =>
      jobs.some(j => j.technician_id === t.id)
    )
    return {
      name:        outletName,
      technicians: outletTechs.length,
      active:      busyTechs.length,
      idle:        outletTechs.length - busyTechs.length,
      overloaded:  busyTechs.slice(0, 3).map(t => t.name),
      free:        outletTechs.filter(t => !jobs.some(j => j.technician_id === t.id)).map(t => t.name),
    }
  })


  // ── Chart data ───────────────────────────────────────────
  const statusChartData = [
    { label: 'Confirmed',      count: jobs.filter(j => j.status === 'confirmed').length,      color: '#3b82f6' },
    { label: 'In Progress',    count: jobs.filter(j => j.status === 'in_progress').length,    color: '#f59e0b' },
    { label: 'Awaiting Parts', count: jobs.filter(j => j.status === 'awaiting_parts').length, color: '#a855f7' },
    { label: 'Pending',        count: jobs.filter(j => j.status === 'pending').length,        color: '#6b7280' },
  ].filter(s => s.count > 0)

  // Jobs per day this week (Mon–Sat)
  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7)) // Monday
  const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const jobsByDay = DAY_LABELS.map((day, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    const next = new Date(d); next.setDate(d.getDate() + 1)
    const count = [...jobs, ...todaysJobs].filter((j: any) => {
      if (!j.scheduled_start) return false
      const s = new Date(j.scheduled_start)
      return s >= d && s < next
    }).length
    return { day, count }
  })

  const completedThisWeek = 0 // placeholder — would need actual_end query

  return (
    <div>
      <Header />
      <div className="p-6 space-y-5 max-w-7xl">

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">{getGreeting()} 👋</h1>
            <p className="text-sm text-gray-400 mt-0.5">{displayDate}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="w-2 h-2 bg-green-400 rounded-full inline-block" />
            Live · 2 outlets online
          </div>
        </div>

        {overdueJobs.length > 0 && (
          <div className="alert-red">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <div className="flex-1">
              <span className="text-sm font-semibold text-red-800">
                {overdueJobs.length} job{overdueJobs.length > 1 ? 's' : ''} overdue — action required
              </span>
              <span className="text-xs text-red-600 ml-2">
                {overdueJobs.slice(0, 3).map(j => j.job_number).join(', ')}
                {overdueJobs.length > 3 ? ` +${overdueJobs.length - 3} more` : ''}
              </span>
            </div>
            <Link href="/bookings?filter=overdue" className="text-xs font-semibold text-red-700 hover:text-red-900 shrink-0">
              View →
            </Link>
          </div>
        )}

        {pending.length > 0 && (
          <div className="alert-amber">
            <InboxIcon className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1">
              <span className="text-sm font-semibold text-amber-800">
                {pending.length} booking request{pending.length > 1 ? 's' : ''} waiting for your approval
              </span>
            </div>
            <Link href="/admin/requests" className="text-xs font-semibold text-amber-700 hover:text-amber-900 shrink-0">
              Review →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-card-accent" style={{ background: s.accent }} />
              <div className="pl-2">
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{s.label}</p>
                  <div className={s.bg + ' p-1.5 rounded-lg'}>
                    <s.icon className={'w-4 h-4 ' + s.color} />
                  </div>
                </div>
                <p className="text-3xl font-bold text-gray-900 mt-2 tabular-nums">{s.value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>
              </div>
            </div>
          ))}
        </div>

        <DashboardCharts
          jobsByStatus={statusChartData}
          jobsByDay={jobsByDay}
          totalActive={activeCount}
          completedThisWeek={completedThisWeek}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">
                {todaysJobs.length > 0 ? "Today's Jobs" : "Active Jobs"}
              </h2>
              <Link href="/bookings" className="text-xs font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {(todaysJobs.length > 0 ? todaysJobs : jobs).slice(0, 5).map((job: any) => (
                <Link key={job.id} href={'/bookings/' + job.id}
                  className="flex items-start gap-4 px-5 py-3.5 hover:bg-gray-50/70 transition-colors group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono text-gray-400 tracking-wide">{job.job_number}</span>
                      <span className={'badge ' + JOB_STATUS_COLORS[job.status as keyof typeof JOB_STATUS_COLORS]}>
                        {JOB_STATUS_LABELS[job.status as keyof typeof JOB_STATUS_LABELS]}
                      </span>
                      {job.priority === 'urgent' && <span className="badge bg-red-100 text-red-700">Urgent</span>}
                    </div>
                    <p className="text-sm font-semibold text-gray-900 mt-1 truncate">{job.description || 'No description'}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={!(job.technician as any)?.name ? 'text-xs text-red-500 font-semibold' : 'text-xs text-gray-400'}>
                        {(job.technician as any)?.name || 'Unassigned'}
                      </span>
                      {job.scheduled_start && (
                        <>
                          <span className="text-gray-300">·</span>
                          <span className="text-xs text-gray-400">
                            {new Date(job.scheduled_start).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-400 mt-1.5 shrink-0 transition-colors" />
                </Link>
              ))}
              {jobs.length === 0 && (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm text-gray-400">No active jobs yet.</p>
                  <Link href="/admin/requests" className="text-xs text-amber-600 font-medium mt-1 block">
                    Approve a booking request to get started →
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-400" /> Technician Load
              </h3>
              {outletSummary.length === 0 ? (
                <p className="text-xs text-gray-400">No technician data</p>
              ) : (
                <div className="space-y-4">
                  {outletSummary.map(o => {
                    const pct = o.technicians > 0 ? Math.round((o.active / o.technicians) * 100) : 0
                    const barColor = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#22c55e'
                    return (
                      <div key={o.name}>
                        <div className="flex justify-between items-baseline mb-1.5">
                          <span className="text-xs font-semibold text-gray-700">{o.name}</span>
                          <span className="text-xs tabular-nums" style={{ color: barColor }}>{pct}% booked</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500"
                            style={{ width: pct + '%', background: barColor }} />
                        </div>
                        <div className="mt-2 space-y-1">
                          {o.overloaded.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                              <span className="text-[11px] text-red-600 font-medium">Busy: {o.overloaded.join(', ')}</span>
                            </div>
                          )}
                          {o.free.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                              <span className="text-[11px] text-green-700">
                                Free: {o.free.slice(0, 2).join(', ')}{o.free.length > 2 ? ' +' + (o.free.length - 2) : ''}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="card p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" /> Follow-ups Due
              </h3>
              {followups.length === 0 ? (
                <p className="text-xs text-gray-400">No follow-ups due this week.</p>
              ) : (
                <div className="space-y-2.5">
                  {followups.map((f: any) => {
                    const isOverdue = f.scheduled_date < new Date().toISOString().split('T')[0]
                    return (
                      <div key={f.id} className="flex items-start gap-2.5">
                        <div className={'w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ' + (isOverdue ? 'bg-red-500' : 'bg-amber-400')} />
                        <div>
                          <p className="text-xs font-semibold text-gray-800">{(f.customer as any)?.company_name || (f.customer as any)?.contact_name || 'Customer'}</p>
                          <p className="text-[11px] text-gray-400">{f.title}</p>
                          <p className={'text-[11px] font-semibold mt-0.5 ' + (isOverdue ? 'text-red-500' : 'text-amber-600')}>
                            {f.scheduled_date}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <Link href="/followups" className="mt-3 pt-3 border-t border-gray-100 text-xs font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1">
                View all follow-ups <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
