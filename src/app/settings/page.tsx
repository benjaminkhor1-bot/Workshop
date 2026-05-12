'use client'

import Header from '@/components/layout/Header'
import { Building2, MapPin, Clock, Bell, Palette, Key, Save } from 'lucide-react'
import { useState } from 'react'

export default function SettingsPage() {
  const [orgName, setOrgName] = useState('Ah Kow Transport Workshop')
  const [reminderDays, setReminderDays] = useState('3')

  return (
    <div>
      <Header title="Settings" />
      <div className="p-6 max-w-2xl space-y-6">

        {/* Organisation */}
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-gray-700">
            <Building2 className="w-4 h-4 text-gray-400" /> Organisation
          </h3>
          <div className="space-y-3">
            <div>
              <label className="label">Workshop Name</label>
              <input className="input" value={orgName} onChange={e => setOrgName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Phone</label>
                <input className="input" defaultValue="04-123 4567" />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input" defaultValue="admin@workshop.com" />
              </div>
            </div>
          </div>
        </div>

        {/* Outlets */}
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-gray-700">
            <MapPin className="w-4 h-4 text-gray-400" /> Outlets
          </h3>
          {[
            { name: 'Penang Main', address: 'Lot 12, Jalan Industri, 11900 Penang', techs: 20 },
            { name: 'Penang Branch', address: 'No. 5, Jalan Perindustrian, 14000 Bukit Mertajam', techs: 5 },
          ].map(o => (
            <div key={o.name} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <div>
                <p className="font-medium text-sm text-gray-900">{o.name}</p>
                <p className="text-xs text-gray-400">{o.address}</p>
                <p className="text-xs text-gray-400">{o.techs} technicians</p>
              </div>
              <button className="btn-secondary text-xs">Edit</button>
            </div>
          ))}
          <button className="btn-ghost text-xs mt-2">+ Add Outlet</button>
        </div>

        {/* Work Schedule */}
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-gray-700">
            <Clock className="w-4 h-4 text-gray-400" /> Work Schedule
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Work Days / Week</label>
              <select className="input">
                <option value="5">5 days</option>
                <option value="6" selected>6 days</option>
                <option value="7">7 days</option>
              </select>
            </div>
            <div>
              <label className="label">Opening Time</label>
              <input type="time" className="input" defaultValue="08:00" />
            </div>
            <div>
              <label className="label">Closing Time</label>
              <input type="time" className="input" defaultValue="18:00" />
            </div>
          </div>
        </div>

        {/* CRM Reminders */}
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-gray-700">
            <Bell className="w-4 h-4 text-gray-400" /> Reminder Settings
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-gray-800">6-month service reminder</p>
                <p className="text-xs text-gray-400">Send reminder 6 months after last service</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-brand-600" />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-gray-100">
              <div>
                <p className="text-sm font-medium text-gray-800">12-month annual reminder</p>
                <p className="text-xs text-gray-400">Annual service & inspection reminder</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-brand-600" />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-gray-100">
              <div>
                <p className="text-sm font-medium text-gray-800">Send reminder X days before due date</p>
                <p className="text-xs text-gray-400">Advance notice for scheduled follow-ups</p>
              </div>
              <div className="flex items-center gap-2">
                <input type="number" min="1" max="30" className="input w-16 text-center"
                  value={reminderDays} onChange={e => setReminderDays(e.target.value)} />
                <span className="text-sm text-gray-500">days</span>
              </div>
            </div>
          </div>
        </div>

        {/* API Integrations */}
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2 text-gray-700">
            <Key className="w-4 h-4 text-gray-400" /> Integrations
          </h3>
          <div className="space-y-3">
            {[
              { name: 'WATI (WhatsApp API)', desc: 'Send automated WhatsApp reminders', connected: false },
              { name: 'Supabase',            desc: 'Database connection',                connected: false },
            ].map(i => (
              <div key={i.name} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{i.name}</p>
                  <p className="text-xs text-gray-400">{i.desc}</p>
                </div>
                <span className={`badge ${i.connected ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {i.connected ? 'Connected' : 'Not connected'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button className="btn-primary">
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>

      </div>
    </div>
  )
}
