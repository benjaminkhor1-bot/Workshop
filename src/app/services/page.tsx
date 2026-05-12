'use client'

import Header from '@/components/layout/Header'
import { Plus, Edit2, Clock, Tag } from 'lucide-react'
import { useState } from 'react'
import { SERVICE_CATEGORY_LABELS, type ServiceCategory } from '@/types'
import { formatDuration } from '@/lib/utils'

const mockServices = [
  { id: '1',  name: 'Full Engine Overhaul',        category: 'engine'       as ServiceCategory, hours: 72,  active: true  },
  { id: '2',  name: 'Engine Tune-Up',              category: 'engine'       as ServiceCategory, hours: 4,   active: true  },
  { id: '3',  name: 'Transmission Repair',         category: 'transmission' as ServiceCategory, hours: 24,  active: true  },
  { id: '4',  name: 'Brake System Service',        category: 'brakes'       as ServiceCategory, hours: 5,   active: true  },
  { id: '5',  name: 'Electrical Diagnostics',      category: 'electrical'   as ServiceCategory, hours: 3,   active: true  },
  { id: '6',  name: 'Tyre Change & Alignment',     category: 'tyres'        as ServiceCategory, hours: 1.5, active: true  },
  { id: '7',  name: 'Air Conditioning Service',    category: 'aircon'       as ServiceCategory, hours: 3,   active: true  },
  { id: '8',  name: 'Suspension & Steering',       category: 'suspension'   as ServiceCategory, hours: 6,   active: true  },
  { id: '9',  name: 'Preventive Maintenance',      category: 'maintenance'  as ServiceCategory, hours: 3,   active: true  },
  { id: '10', name: 'Body Repair & Welding',       category: 'body'         as ServiceCategory, hours: 24,  active: true  },
  { id: '11', name: 'Exhaust System Repair',       category: 'engine'       as ServiceCategory, hours: 4,   active: true  },
  { id: '12', name: 'Cooling System Service',      category: 'engine'       as ServiceCategory, hours: 3,   active: false },
  { id: '13', name: 'Hydraulic System Repair',     category: 'other'        as ServiceCategory, hours: 8,   active: true  },
  { id: '14', name: 'Annual Safety Inspection',    category: 'maintenance'  as ServiceCategory, hours: 2,   active: true  },
]

const categoryColors: Record<ServiceCategory, string> = {
  engine:       'bg-red-50 text-red-700 border-red-100',
  transmission: 'bg-purple-50 text-purple-700 border-purple-100',
  brakes:       'bg-orange-50 text-orange-700 border-orange-100',
  electrical:   'bg-yellow-50 text-yellow-700 border-yellow-100',
  tyres:        'bg-blue-50 text-blue-700 border-blue-100',
  aircon:       'bg-cyan-50 text-cyan-700 border-cyan-100',
  suspension:   'bg-indigo-50 text-indigo-700 border-indigo-100',
  maintenance:  'bg-green-50 text-green-700 border-green-100',
  body:         'bg-pink-50 text-pink-700 border-pink-100',
  other:        'bg-gray-50 text-gray-700 border-gray-100',
  general:      'bg-gray-50 text-gray-700 border-gray-100',
}

export default function ServicesPage() {
  const [activeOnly, setActiveOnly] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('all')

  const filtered = mockServices.filter(s =>
    (!activeOnly || s.active) &&
    (categoryFilter === 'all' || s.category === categoryFilter)
  )

  const grouped = filtered.reduce((acc, s) => {
    if (!acc[s.category]) acc[s.category] = []
    acc[s.category].push(s)
    return acc
  }, {} as Record<string, typeof mockServices>)

  return (
    <div>
      <Header title="Service Catalogue" />
      <div className="p-6">
        <div className="page-header">
          <p className="text-sm text-gray-500">{filtered.length} services</p>
          <div className="flex gap-2">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" checked={activeOnly} onChange={e => setActiveOnly(e.target.checked)}
                className="rounded" />
              Active only
            </label>
            <button className="btn-primary">
              <Plus className="w-4 h-4" /> Add Service
            </button>
          </div>
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button onClick={() => setCategoryFilter('all')}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors
              ${categoryFilter === 'all' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
            All
          </button>
          {(Object.keys(categoryColors) as ServiceCategory[]).map(cat => (
            <button key={cat} onClick={() => setCategoryFilter(cat)}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors
                ${categoryFilter === cat ? `${categoryColors[cat]} font-semibold` : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
              {SERVICE_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Grouped table */}
        <div className="space-y-4">
          {Object.entries(grouped).map(([cat, services]) => (
            <div key={cat} className="card overflow-hidden">
              <div className={`px-4 py-2.5 border-b border-gray-100 flex items-center gap-2 ${categoryColors[cat as ServiceCategory]}`}>
                <Tag className="w-3.5 h-3.5" />
                <span className="text-sm font-semibold">{SERVICE_CATEGORY_LABELS[cat as ServiceCategory]}</span>
                <span className="ml-auto text-xs opacity-60">{services.length} services</span>
              </div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-gray-50">
                  {services.map(s => (
                    <tr key={s.id} className="table-row-hover">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <p className={`font-medium ${!s.active ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{s.name}</p>
                          {!s.active && <span className="badge bg-gray-100 text-gray-400 text-xs">Inactive</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {formatDuration(s.hours)}
                          <span className="text-xs text-gray-400">
                            ({s.hours >= 8 ? `${Math.ceil(s.hours / 8)} days` : 'same day'})
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="btn-ghost p-1.5">
                          <Edit2 className="w-3.5 h-3.5 text-gray-400" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
