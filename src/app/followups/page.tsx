'use client'

import Header from '@/components/layout/Header'
import { Bell, Send, Phone, CheckCircle2, Clock, AlertCircle } from 'lucide-react'
import { useState } from 'react'

const mockFollowups = [
  { id: '1', customer: 'Ah Kow Transport Sdn Bhd',   contact: 'Ah Kow',          phone: '012-345 6789', vehicle: 'SGK 2341', type: '6-month service',   due: '2026-05-10', status: 'pending',   channel: 'whatsapp', last_job: 'Brake System Service' },
  { id: '2', customer: 'Mega Freight Sdn Bhd',        contact: 'Michael Tan',      phone: '019-876 5432', vehicle: 'WMB 3344', type: '12-month annual',   due: '2026-05-11', status: 'pending',   channel: 'whatsapp', last_job: 'Full Engine Overhaul' },
  { id: '3', customer: 'Penang Bulk Carrier',         contact: 'Ahmad Firdaus',    phone: '017-234 5678', vehicle: 'PGH 5566', type: '6-month service',   due: '2026-05-12', status: 'pending',   channel: 'whatsapp', last_job: 'Preventive Maintenance' },
  { id: '4', customer: 'Lim Brothers Logistics',      contact: 'Lim Chee Keong',   phone: '016-789 0123', vehicle: 'PBF 7890', type: 'Follow-up call',    due: '2026-05-08', status: 'overdue',   channel: 'phone',    last_job: 'Tyre Change' },
  { id: '5', customer: 'Soon Huat Sdn Bhd',           contact: 'Peter Soon',       phone: '011-222 3344', vehicle: 'PHB 1122', type: '6-month service',   due: '2026-05-05', status: 'sent',      channel: 'whatsapp', last_job: 'AC Service' },
  { id: '6', customer: 'TL Freight & Cargo',          contact: 'Tang Lee',         phone: '013-456 7890', vehicle: 'VDF 4456', type: 'Welcome message',   due: '2026-05-10', status: 'pending',   channel: 'whatsapp', last_job: 'First visit' },
]

const messageTemplates: Record<string, string> = {
  '6-month service':  `Hi {name}! 👋 This is a reminder from WorkshopOS that your lorry {plate} is due for its 6-month service. Give us a call or reply here to book your appointment. Thank you!`,
  '12-month annual':  `Hi {name}! 👋 Your lorry {plate} is due for its annual service and inspection. We recommend booking early to avoid downtime. Call us to arrange. Thank you!`,
  'Follow-up call':   `Hi {name}, just following up on the recent repair work for {plate}. Is everything running well? Let us know if you need anything. 🔧`,
  'Welcome message':  `Hi {name}! 👋 Welcome to WorkshopOS. We're glad to have your business. If you have any questions or need to book a service for {plate}, just message us here. Thank you!`,
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  sent:    'bg-green-100 text-green-700',
  overdue: 'bg-red-100 text-red-700',
  failed:  'bg-gray-100 text-gray-500',
}

export default function FollowupsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState('pending')
  const [previewMsg, setPreviewMsg] = useState('')

  const filtered = mockFollowups.filter(f =>
    filter === 'all' || f.status === filter
  )

  const handleSelect = (f: typeof mockFollowups[0]) => {
    setSelectedId(f.id)
    const template = messageTemplates[f.type] || messageTemplates['Follow-up call']
    setPreviewMsg(
      template.replace('{name}', f.contact).replace('{plate}', f.vehicle)
    )
  }

  const pendingCount = mockFollowups.filter(f => f.status === 'pending').length
  const overdueCount = mockFollowups.filter(f => f.status === 'overdue').length

  return (
    <div>
      <Header title="Follow-Ups & Reminders" />
      <div className="p-6">

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{pendingCount}</p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600">{overdueCount}</p>
              <p className="text-xs text-gray-500">Overdue</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{mockFollowups.filter(f => f.status === 'sent').length}</p>
              <p className="text-xs text-gray-500">Sent this month</p>
            </div>
          </div>
        </div>

        <div className="flex gap-6">
          {/* List */}
          <div className="flex-1">
            {/* Filter tabs */}
            <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden w-fit mb-4">
              {['all', 'pending', 'overdue', 'sent'].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-4 py-2 text-xs font-medium capitalize transition-colors
                    ${filter === f ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filtered.map(f => (
                <div key={f.id}
                  onClick={() => handleSelect(f)}
                  className={`card p-4 cursor-pointer transition-all hover:shadow-md
                    ${selectedId === f.id ? 'ring-2 ring-brand-500' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-gray-900 text-sm">{f.customer}</p>
                        <span className={`badge ${statusColors[f.status]}`}>{f.status}</span>
                        {f.status === 'overdue' && <span className="badge bg-red-100 text-red-600">⚠ Overdue</span>}
                      </div>
                      <p className="text-xs text-gray-500">{f.vehicle} · {f.type}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Last: {f.last_job}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-xs font-medium ${f.status === 'overdue' ? 'text-red-600' : 'text-gray-500'}`}>
                        Due: {f.due}
                      </p>
                      <div className="flex items-center gap-1 mt-1 justify-end">
                        <Phone className="w-3 h-3 text-gray-300" />
                        <span className="text-xs text-gray-400">{f.phone}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Message preview panel */}
          {selectedId && (
            <div className="w-80 shrink-0">
              <div className="card p-4 sticky top-20">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-gray-400" /> Send Reminder
                </h3>
                <div className="bg-green-50 border border-green-100 rounded-xl p-3 mb-3">
                  <p className="text-xs font-medium text-green-700 mb-1">WhatsApp Preview</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{previewMsg}</p>
                </div>
                <textarea
                  className="input resize-none text-sm mb-3"
                  rows={4}
                  value={previewMsg}
                  onChange={e => setPreviewMsg(e.target.value)}
                />
                <div className="flex gap-2">
                  <button className="btn-primary flex-1 text-xs">
                    <Send className="w-3.5 h-3.5" /> Send via WhatsApp
                  </button>
                  <button className="btn-secondary text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Sent
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-2 text-center">
                  Requires WATI API connection for auto-send
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
