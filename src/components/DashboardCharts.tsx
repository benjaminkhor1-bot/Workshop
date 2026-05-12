'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'

interface Props {
  jobsByStatus: { label: string; count: number; color: string }[]
  jobsByDay:    { day: string; count: number }[]
  totalActive:  number
  completedThisWeek: number
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#0D1117', border: '1px solid #21262D',
      borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#e6edf3'
    }}>
      <p style={{ margin: 0, fontWeight: 600 }}>{label ?? payload[0]?.name}</p>
      <p style={{ margin: '2px 0 0', color: '#f59e0b' }}>{payload[0]?.value} jobs</p>
    </div>
  )
}

export default function DashboardCharts({ jobsByStatus, jobsByDay, totalActive, completedThisWeek }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

      {/* Jobs by status — donut */}
      <div className="card p-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Active jobs by status</p>
        {totalActive === 0 ? (
          <div className="flex items-center justify-center h-36 text-sm text-gray-400">No active jobs</div>
        ) : (
          <div className="flex items-center gap-6">
            <div style={{ width: 140, height: 140, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={jobsByStatus}
                    cx="50%" cy="50%"
                    innerRadius={42} outerRadius={62}
                    dataKey="count" nameKey="label"
                    paddingAngle={2}
                  >
                    {jobsByStatus.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {jobsByStatus.map((s) => (
                <div key={s.label} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
                    <span className="text-gray-600">{s.label}</span>
                  </span>
                  <span className="font-semibold text-gray-900 tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Jobs per day this week — bar */}
      <div className="card p-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Jobs scheduled this week</p>
        {jobsByDay.every(d => d.count === 0) ? (
          <div className="flex items-center justify-center h-36 text-sm text-gray-400">No jobs scheduled this week</div>
        ) : (
          <div style={{ height: 140 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={jobsByDay} barSize={24} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(245,158,11,0.06)' }} />
                <Bar dataKey="count" name="Jobs" radius={[4, 4, 0, 0]}>
                  {jobsByDay.map((entry, i) => (
                    <Cell key={i} fill={entry.count > 0 ? '#f59e0b' : '#e5e7eb'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-50">
          <span className="font-semibold text-gray-700">{completedThisWeek}</span> completed this week
        </p>
      </div>

    </div>
  )
}
