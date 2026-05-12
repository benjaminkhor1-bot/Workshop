'use client'

import Header from '@/components/layout/Header'
import { ArrowLeft, Save } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { LORRY_TYPE_LABELS, SERVICE_CATEGORY_LABELS } from '@/types'

const serviceOptions = [
  { id: '1', name: 'Full Engine Overhaul',       hours: 72, category: 'engine' },
  { id: '2', name: 'Engine Tune-Up',             hours: 4,  category: 'engine' },
  { id: '3', name: 'Transmission Repair',        hours: 24, category: 'transmission' },
  { id: '4', name: 'Brake System Service',       hours: 5,  category: 'brakes' },
  { id: '5', name: 'Electrical Diagnostics',     hours: 3,  category: 'electrical' },
  { id: '6', name: 'Tyre Change & Alignment',    hours: 1.5, category: 'tyres' },
  { id: '7', name: 'Air Conditioning Service',   hours: 3,  category: 'aircon' },
  { id: '8', name: 'Suspension & Steering',      hours: 6,  category: 'suspension' },
  { id: '9', name: 'Preventive Maintenance',     hours: 3,  category: 'maintenance' },
  { id: '10', name: 'Body Repair & Welding',     hours: 24, category: 'body' },
]

const technicianOptions = [
  { id: '1', name: 'Ravi Kumar',   outlet: 'Penang Main',   skills: ['engine', 'transmission'] },
  { id: '2', name: 'Muthu Samy',   outlet: 'Penang Main',   skills: ['brakes', 'suspension'] },
  { id: '3', name: 'Ali Hassan',   outlet: 'Penang Branch', skills: ['tyres', 'maintenance'] },
  { id: '4', name: 'Kumar Das',    outlet: 'Penang Main',   skills: ['transmission', 'engine'] },
  { id: '5', name: 'Suresh M.',    outlet: 'Penang Branch', skills: ['electrical', 'aircon'] },
  { id: '6', name: 'Tan Wei Lim',  outlet: 'Penang Main',   skills: ['body', 'welding'] },
]

export default function NewJobPage() {
  const [form, setForm] = useState({
    outlet: '',
    customerName: '',
    customerPhone: '',
    companyName: '',
    plateNumber: '',
    lorryType: '',
    serviceTypeId: '',
    technicianId: '',
    scheduledStart: '',
    scheduledEnd: '',
    priority: 'normal',
    description: '',
    notes: '',
  })

  const selectedService = serviceOptions.find(s => s.id === form.serviceTypeId)

  const handleChange = (field: string, value: string) => {
    setForm(prev => {
      const updated = { ...prev, [field]: value }
      // Auto-calculate end time from estimated hours
      if ((field === 'scheduledStart' || field === 'serviceTypeId') && updated.scheduledStart) {
        const service = serviceOptions.find(s => s.id === updated.serviceTypeId)
        if (service && updated.scheduledStart) {
          const start = new Date(updated.scheduledStart)
          start.setHours(start.getHours() + service.hours)
          updated.scheduledEnd = start.toISOString().slice(0, 16)
        }
      }
      return updated
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Supabase insert
    console.log('Submit:', form)
    alert('Job created! (Connect Supabase to persist data)')
  }

  return (
    <div>
      <Header title="New Job" />
      <div className="p-6 max-w-3xl">

        <div className="flex items-center gap-3 mb-6">
          <Link href="/bookings" className="btn-ghost p-2">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1>Create New Job</h1>
            <p className="text-sm text-gray-500">Fill in the details below to log a new repair job.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Outlet & Priority */}
          <div className="card p-5">
            <h3 className="mb-4 text-gray-700">Job Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Outlet *</label>
                <select required className="input" value={form.outlet} onChange={e => handleChange('outlet', e.target.value)}>
                  <option value="">Select outlet</option>
                  <option value="penang-main">Penang Main (20 technicians)</option>
                  <option value="penang-branch">Penang Branch (5 technicians)</option>
                </select>
              </div>
              <div>
                <label className="label">Priority</label>
                <select className="input" value={form.priority} onChange={e => handleChange('priority', e.target.value)}>
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
          </div>

          {/* Customer */}
          <div className="card p-5">
            <h3 className="mb-4 text-gray-700">Customer</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Contact Name *</label>
                <input required type="text" className="input" placeholder="e.g. Ah Kow"
                  value={form.customerName} onChange={e => handleChange('customerName', e.target.value)} />
              </div>
              <div>
                <label className="label">Phone *</label>
                <input required type="tel" className="input" placeholder="e.g. 012-345 6789"
                  value={form.customerPhone} onChange={e => handleChange('customerPhone', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Company Name</label>
                <input type="text" className="input" placeholder="e.g. Ah Kow Transport Sdn Bhd"
                  value={form.companyName} onChange={e => handleChange('companyName', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Vehicle */}
          <div className="card p-5">
            <h3 className="mb-4 text-gray-700">Vehicle</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Plate Number *</label>
                <input required type="text" className="input" placeholder="e.g. SGK 2341"
                  value={form.plateNumber} onChange={e => handleChange('plateNumber', e.target.value.toUpperCase())} />
              </div>
              <div>
                <label className="label">Lorry Type *</label>
                <select required className="input" value={form.lorryType} onChange={e => handleChange('lorryType', e.target.value)}>
                  <option value="">Select type</option>
                  {Object.entries(LORRY_TYPE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Service */}
          <div className="card p-5">
            <h3 className="mb-4 text-gray-700">Service & Scheduling</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Service Type *</label>
                <select required className="input" value={form.serviceTypeId} onChange={e => handleChange('serviceTypeId', e.target.value)}>
                  <option value="">Select service</option>
                  {serviceOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.hours < 1 ? `${s.hours * 60}min` : `~${s.hours}h`})
                    </option>
                  ))}
                </select>
                {selectedService && (
                  <p className="text-xs text-gray-400 mt-1">
                    Estimated: {selectedService.hours < 24 ? `${selectedService.hours} hours` : `${Math.round(selectedService.hours / 8)} working days`}
                  </p>
                )}
              </div>
              <div>
                <label className="label">Assigned Technician</label>
                <select className="input" value={form.technicianId} onChange={e => handleChange('technicianId', e.target.value)}>
                  <option value="">Unassigned</option>
                  {technicianOptions.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.outlet})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Scheduled Start *</label>
                <input required type="datetime-local" className="input"
                  value={form.scheduledStart} onChange={e => handleChange('scheduledStart', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Scheduled End (auto-filled)</label>
                <input type="datetime-local" className="input bg-gray-50"
                  value={form.scheduledEnd} onChange={e => handleChange('scheduledEnd', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Job Description</label>
                <textarea className="input resize-none" rows={3}
                  placeholder="Describe the issue or work required..."
                  value={form.description} onChange={e => handleChange('description', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Internal Notes</label>
                <textarea className="input resize-none" rows={2}
                  placeholder="Internal notes for the team..."
                  value={form.notes} onChange={e => handleChange('notes', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end">
            <Link href="/bookings" className="btn-secondary">Cancel</Link>
            <button type="submit" className="btn-primary">
              <Save className="w-4 h-4" /> Create Job
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}
