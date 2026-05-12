import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return format(new Date(date), 'dd MMM yyyy')
}

export function formatDateTime(date: string | Date) {
  return format(new Date(date), 'dd MMM yyyy, h:mm a')
}

export function formatTimeAgo(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}

export function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`
  if (hours === Math.floor(hours)) return `${hours}h`
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return `${h}h ${m}m`
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function formatPhone(phone: string): string {
  // Malaysian format: +60 12-345 6789
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('60')) {
    const local = cleaned.slice(2)
    if (local.startsWith('1')) {
      return `+60 ${local.slice(0, 2)}-${local.slice(2, 5)} ${local.slice(5)}`
    }
    return `+60 ${local.slice(0, 1)}-${local.slice(1, 4)} ${local.slice(4)}`
  }
  return phone
}
