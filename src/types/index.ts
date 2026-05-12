// ============================================================
// WorkshopOS — TypeScript Types
// ============================================================

export type Plan = 'starter' | 'pro' | 'enterprise'
export type JobStatus = 'pending' | 'confirmed' | 'in_progress' | 'awaiting_parts' | 'completed' | 'invoiced' | 'cancelled'
export type JobPriority = 'low' | 'normal' | 'high' | 'urgent'
export type LorryType = 'rigid' | 'semi_trailer' | 'tipper' | 'tanker' | 'refrigerated' | 'flatbed' | 'curtainsider' | 'low_loader' | 'custom'
export type ServiceCategory = 'engine' | 'electrical' | 'body' | 'maintenance' | 'transmission' | 'brakes' | 'suspension' | 'tyres' | 'aircon' | 'other' | 'general'
export type LeadStatus = 'new' | 'active' | 'inactive' | 'lost'
export type FollowupType = 'service_reminder' | 'follow_up' | 'custom' | 'welcome' | 'birthday'
export type FollowupStatus = 'pending' | 'sent' | 'failed' | 'cancelled'
export type FollowupChannel = 'whatsapp' | 'sms' | 'email'

export interface Organization {
  id: string
  name: string
  slug: string
  plan: Plan
  phone?: string
  email?: string
  address?: string
  city?: string
  logo_url?: string
  created_at: string
}

export interface Outlet {
  id: string
  org_id: string
  name: string
  address?: string
  city?: string
  phone?: string
  work_days: number
  open_time: string
  close_time: string
  is_active: boolean
  created_at: string
}

export interface Technician {
  id: string
  org_id: string
  outlet_id?: string
  name: string
  phone?: string
  ic_number?: string
  specialisations: string[]
  is_active: boolean
  created_at: string
  outlet?: Outlet
}

export interface ServiceType {
  id: string
  org_id: string
  name: string
  description?: string
  category: ServiceCategory
  estimated_hours: number
  is_active: boolean
  created_at: string
}

export interface Customer {
  id: string
  org_id: string
  company_name?: string
  contact_name: string
  phone?: string
  email?: string
  address?: string
  city?: string
  notes?: string
  lead_status: LeadStatus
  source?: string
  created_at: string
  updated_at: string
  vehicles?: Vehicle[]
  jobs?: Job[]
}

export interface Vehicle {
  id: string
  org_id: string
  customer_id: string
  plate_number: string
  lorry_type: LorryType
  make?: string
  model?: string
  year?: number
  engine_no?: string
  chassis_no?: string
  notes?: string
  created_at: string
  customer?: Customer
}

export interface Job {
  id: string
  org_id: string
  booking_request_id?: string
  outlet_id?: string
  customer_id?: string
  vehicle_id?: string
  technician_id?: string
  service_type_id?: string
  job_number: string
  status: JobStatus
  priority: JobPriority
  scheduled_start?: string
  scheduled_end?: string
  actual_start?: string
  actual_end?: string
  description?: string
  internal_notes?: string
  created_at: string
  updated_at: string
  outlet?: Outlet
  customer?: Customer
  vehicle?: Vehicle
  technician?: Technician
  service_type?: ServiceType
}

export interface Followup {
  id: string
  org_id: string
  customer_id: string
  vehicle_id?: string
  job_id?: string
  type: FollowupType
  title: string
  message?: string
  scheduled_date: string
  sent_at?: string
  status: FollowupStatus
  channel: FollowupChannel
  created_at: string
  customer?: Customer
  vehicle?: Vehicle
  job?: Job
}

// ============================================================
// UI / Display helpers
// ============================================================

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  pending:        'Pending',
  confirmed:      'Confirmed',
  in_progress:    'In Progress',
  awaiting_parts: 'Awaiting Parts',
  completed:      'Completed',
  invoiced:       'Invoiced',
  cancelled:      'Cancelled',
}

export const JOB_STATUS_COLORS: Record<JobStatus, string> = {
  pending:        'bg-yellow-100 text-yellow-800',
  confirmed:      'bg-blue-100 text-blue-800',
  in_progress:    'bg-orange-100 text-orange-800',
  awaiting_parts: 'bg-purple-100 text-purple-700',
  completed:      'bg-green-100 text-green-800',
  invoiced:       'bg-indigo-100 text-indigo-700',
  cancelled:      'bg-gray-100 text-gray-500',
}

export const PRIORITY_COLORS: Record<JobPriority, string> = {
  low:    'bg-gray-100 text-gray-600',
  normal: 'bg-blue-50 text-blue-700',
  high:   'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
}

export const LORRY_TYPE_LABELS: Record<LorryType, string> = {
  rigid:         'Rigid / Box Lorry',
  semi_trailer:  'Semi-Trailer / Prime Mover',
  tipper:        'Tipper / Dump Truck',
  tanker:        'Tanker',
  refrigerated:  'Refrigerated Truck',
  flatbed:       'Flatbed',
  curtainsider:  'Curtainsider',
  low_loader:    'Low Loader',
  custom:        'Custom / Other',
}

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  engine:        'Engine',
  electrical:    'Electrical',
  body:          'Body & Welding',
  maintenance:   'Preventive Maintenance',
  transmission:  'Transmission',
  brakes:        'Brakes',
  suspension:    'Suspension & Steering',
  tyres:         'Tyres',
  aircon:        'Air Conditioning',
  other:         'Other',
  general:       'General',
}
