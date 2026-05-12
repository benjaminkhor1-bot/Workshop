'use client'

import { useState } from 'react'
import { Wrench, CheckCircle2 } from 'lucide-react'
import { supabase, DEFAULT_ORG_ID } from '@/lib/supabase'

const LORRY_TYPES = [
  'Semi-Trailer',
  'Tipper Lorry',
  'Rigid Lorry',
  'Tanker',
  'Flatbed',
  'Refrigerated',
  'Container Truck',
  'Pickup Truck',
  'Others',
]

const OUTLETS = [
  { value: 'main',   label: 'Bukit Mertajam Main — 898, Jalan Pengkalan, Bukit Tengah' },
  { value: 'branch', label: 'Penang Branch — No. 5, Jalan Perindustrian, 14000 Bukit Mertajam' },
]

const SOURCES = [
  'Referral from friend / colleague',
  'Saw our signboard',
  'WhatsApp / Phone enquiry',
  'Facebook / Instagram',
  'Google Search',
  'Existing customer',
  'Others',
]

type Step = 'form' | 'submitted'

export default function BookingPage() {
  const [step, setStep] = useState<Step>('form')
  const [loading, setLoading] = useState(false)
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [form, setForm] = useState({
    contact_name:  '',
    company_name:  '',
    phone:         '',
    email:         '',
    plate_number:  '',
    lorry_type:    '',
    issue_desc:    '',
    preferred_date: '',
    outlet_pref:   '',
    source:        '',
  })

  function set(key: keyof typeof form, val: string) {
    setForm(f => ({ ...f, [key]: val }))
    if (errors[key]) setErrors(e => { const n = { ...e }; delete n[key]; return n })
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!form.contact_name.trim())  e.contact_name  = 'Name is required'
    if (!form.phone.trim())         e.phone         = 'WhatsApp number is required'
    if (!form.plate_number.trim())  e.plate_number  = 'Vehicle plate is required'
    if (!form.lorry_type)           e.lorry_type    = 'Please select lorry type'
    if (!form.issue_desc.trim())    e.issue_desc    = 'Please describe the issue'
    if (!form.preferred_date)       e.preferred_date = 'Please select a preferred date'
    if (!form.outlet_pref)          e.outlet_pref   = 'Please select an outlet'
    if (!consent)                   e.consent       = 'Please agree to the privacy policy'
    return e
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    try {
      const { error } = await supabase.from('booking_requests').insert({
        org_id:         DEFAULT_ORG_ID,
        contact_name:   form.contact_name,
        company_name:   form.company_name || null,
        phone:          form.phone,
        email:          form.email || null,
        plate_number:   form.plate_number,
        lorry_type:     form.lorry_type,
        issue_desc:     form.issue_desc,
        preferred_date: form.preferred_date,
        outlet_pref:    form.outlet_pref,
        source:         form.source || null,
        pdpa_consent:   true,
        status:         'pending',
      })
      if (error) throw error
      setStep('submitted')
    } catch (err: any) {
      setErrors({ submit: err.message || 'Something went wrong. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (step === 'submitted') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#F8F7F5' }}>
        <div className="w-full max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Request Received!</h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            Thank you, <strong>{form.contact_name}</strong>. We've received your booking request for
            vehicle <strong>{form.plate_number.toUpperCase()}</strong>.
          </p>
          <div className="mt-5 card p-4 text-left space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">What happens next</p>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
              <p className="text-sm text-gray-700">Our team will review your request within 1 business day</p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
              <p className="text-sm text-gray-700">You'll receive a confirmation via WhatsApp at <strong>{form.phone}</strong></p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
              <p className="text-sm text-gray-700">Bring your lorry in on the confirmed date</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4">
            Questions? Call us at <a href="tel:+60123456789" className="text-brand-600 font-medium">+60 12-345 6789</a>
          </p>
        </div>
      </div>
    )
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen" style={{ background: '#F8F7F5' }}>
      {/* Hero / Landing Section */}
      <div style={{ background: '#0D1117' }} className="relative overflow-hidden">
        {/* Subtle dot pattern */}
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(circle, #f59e0b 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative max-w-lg mx-auto px-5 py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Wrench className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight leading-tight">
            Lean Sheng Trucks
          </h1>
          <p className="text-brand-400 font-semibold text-sm mt-0.5">Sdn Bhd · Bukit Mertajam, Penang</p>
          <p className="text-gray-400 text-sm mt-3 leading-relaxed">
            Pakar servis lori &amp; kenderaan berat anda.<br />
            <span className="text-gray-500">Your heavy vehicle service specialist.</span>
          </p>
          <div className="flex items-center justify-center gap-4 mt-4">
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
              Open 8am – 10pm
            </div>
            <span className="text-gray-600">·</span>
            <div className="text-xs text-gray-400">Mon – Sat</div>
            <span className="text-gray-600">·</span>
            <a href="tel:+60123456789" className="text-xs text-brand-400 font-medium">+60 12-345 6789</a>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 pb-12">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-900">Book a Service Appointment</h2>
          <p className="text-sm text-gray-500 mt-1">
            Fill in the form and we'll confirm your slot via WhatsApp within 1 business day.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Contact Info */}
          <div className="card p-5 space-y-4">
            <p className="section-label">Your Details</p>

            <div>
              <label className="label-normal">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                className={`input ${errors.contact_name ? 'input-error' : ''}`}
                placeholder="e.g. Ahmad bin Razali"
                value={form.contact_name}
                onChange={e => set('contact_name', e.target.value)}
              />
              {errors.contact_name && <p className="text-xs text-red-500 mt-1">{errors.contact_name}</p>}
            </div>

            <div>
              <label className="label-normal">Company Name <span className="text-xs text-gray-400">(optional)</span></label>
              <input
                className="input"
                placeholder="e.g. Syarikat Maju Transport Sdn Bhd"
                value={form.company_name}
                onChange={e => set('company_name', e.target.value)}
              />
            </div>

            <div>
              <label className="label-normal">
                WhatsApp Number <span className="text-red-500">*</span>
              </label>
              <input
                className={`input ${errors.phone ? 'input-error' : ''}`}
                placeholder="e.g. 012-345 6789"
                type="tel"
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
              />
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label className="label-normal">Email <span className="text-xs text-gray-400">(optional)</span></label>
              <input
                className="input"
                placeholder="e.g. ahmad@company.com"
                type="email"
                value={form.email}
                onChange={e => set('email', e.target.value)}
              />
            </div>
          </div>

          {/* Vehicle Info */}
          <div className="card p-5 space-y-4">
            <p className="section-label">Vehicle Details</p>

            <div>
              <label className="label-normal">
                Vehicle Plate Number <span className="text-red-500">*</span>
              </label>
              <input
                className={`input uppercase ${errors.plate_number ? 'input-error' : ''}`}
                placeholder="e.g. PBK 1234"
                value={form.plate_number}
                onChange={e => set('plate_number', e.target.value.toUpperCase())}
              />
              {errors.plate_number && <p className="text-xs text-red-500 mt-1">{errors.plate_number}</p>}
            </div>

            <div>
              <label className="label-normal">
                Lorry / Vehicle Type <span className="text-red-500">*</span>
              </label>
              <select
                className={`input ${errors.lorry_type ? 'input-error' : ''}`}
                value={form.lorry_type}
                onChange={e => set('lorry_type', e.target.value)}
              >
                <option value="">Select type...</option>
                {LORRY_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {errors.lorry_type && <p className="text-xs text-red-500 mt-1">{errors.lorry_type}</p>}
            </div>

            <div>
              <label className="label-normal">
                Describe the Issue <span className="text-red-500">*</span>
              </label>
              <textarea
                className={`input resize-none ${errors.issue_desc ? 'input-error' : ''}`}
                rows={3}
                placeholder="e.g. Engine overheating, brake noise when stopping, oil leak under the truck..."
                value={form.issue_desc}
                onChange={e => set('issue_desc', e.target.value)}
              />
              {errors.issue_desc && <p className="text-xs text-red-500 mt-1">{errors.issue_desc}</p>}
            </div>
          </div>

          {/* Booking Preferences */}
          <div className="card p-5 space-y-4">
            <p className="section-label">Booking Preferences</p>

            <div>
              <label className="label-normal">
                Preferred Date <span className="text-red-500">*</span>
              </label>
              <input
                className={`input ${errors.preferred_date ? 'input-error' : ''}`}
                type="date"
                min={today}
                value={form.preferred_date}
                onChange={e => set('preferred_date', e.target.value)}
              />
              <p className="text-[11px] text-gray-400 mt-1">We operate Monday–Saturday. We'll confirm the exact time via WhatsApp.</p>
              {errors.preferred_date && <p className="text-xs text-red-500 mt-1">{errors.preferred_date}</p>}
            </div>

            <div>
              <label className="label-normal">
                Preferred Outlet <span className="text-red-500">*</span>
              </label>
              <select
                className={`input ${errors.outlet_pref ? 'input-error' : ''}`}
                value={form.outlet_pref}
                onChange={e => set('outlet_pref', e.target.value)}
              >
                <option value="">Select outlet...</option>
                {OUTLETS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {errors.outlet_pref && <p className="text-xs text-red-500 mt-1">{errors.outlet_pref}</p>}
            </div>

            <div>
              <label className="label-normal">How did you hear about us? <span className="text-xs text-gray-400">(optional)</span></label>
              <select
                className="input"
                value={form.source}
                onChange={e => set('source', e.target.value)}
              >
                <option value="">Select...</option>
                {SOURCES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* PDPA Consent */}
          <div className={`card p-4 ${errors.consent ? 'border-red-200' : ''}`}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 w-4 h-4 rounded accent-brand-600 shrink-0"
                checked={consent}
                onChange={e => {
                  setConsent(e.target.checked)
                  if (errors.consent) setErrors(v => { const n = { ...v }; delete n.consent; return n })
                }}
              />
              <span className="text-xs text-gray-600 leading-relaxed">
                I agree that Lean Sheng Trucks Sdn Bhd may collect and use my personal data
                (name, phone number, vehicle details) for the purpose of processing my service request,
                in accordance with Malaysia's{' '}
                <a href="#" className="text-brand-600 underline">Personal Data Protection Act 2010 (PDPA)</a>.
              </span>
            </label>
            {errors.consent && <p className="text-xs text-red-500 mt-2 ml-7">{errors.consent}</p>}
          </div>

          {errors.submit && (
            <div className="flex items-center gap-2.5 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5">
              <span className="text-sm text-red-700">{errors.submit}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center py-3 text-base"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Submitting...
              </span>
            ) : 'Submit Booking Request'}
          </button>

          <p className="text-center text-xs text-gray-400">
            Questions? WhatsApp us at{' '}
            <a href="https://wa.me/60123456789" className="text-brand-600 font-medium">+60 12-345 6789</a>
          </p>
        </form>
      </div>
    </div>
  )
}
              <span className="text-sm text-red-700">{errors.submit}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center py-3 text-base"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Submitting...
              </span>
            ) : 'Submit Booking Request'}
          </button>

          <p className="text-center text-xs text-gray-400">
            Questions? WhatsApp us at{' '}
            <a href="https://wa.me/60123456789" className="text-brand-600 font-medium">+60 12-345 6789</a>
          </p>
        </form>
      </div>
    </div>
  )
}
