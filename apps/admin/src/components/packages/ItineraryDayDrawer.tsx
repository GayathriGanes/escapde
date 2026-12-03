import React, { useEffect, useState } from 'react'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import type { ApiItineraryDay, ApiTextEntry } from '../../lib/api'
import { Drawer } from '../ui/Drawer'

interface ItineraryDayDrawerProps {
  isOpen: boolean
  onClose: () => void
  mode: 'add' | 'edit'
  initialDay?: ApiItineraryDay | null
  nextDayNumber: number
  packageTitle: string
  onSave: (day: ApiItineraryDay) => Promise<void>
}

const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner'] as const

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export const ItineraryDayDrawer: React.FC<ItineraryDayDrawerProps> = ({
  isOpen,
  onClose,
  mode,
  initialDay,
  nextDayNumber,
  packageTitle,
  onSave,
}) => {
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [transfer, setTransfer] = useState('')
  const [accommodation, setAccommodation] = useState('')
  const [meals, setMeals] = useState<string[]>([])
  const [activities, setActivities] = useState<ApiTextEntry[]>([])
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    setError(null)
    if (mode === 'edit' && initialDay) {
      setTitle(initialDay.title)
      setLocation(initialDay.location || '')
      setDescription(initialDay.description || '')
      setTransfer(initialDay.transfer || '')
      setAccommodation(initialDay.accommodation || '')
      setMeals(initialDay.meals || [])
      setActivities(initialDay.activities || [])
      setNotes(initialDay.notes || '')
    } else {
      setTitle('')
      setLocation('')
      setDescription('')
      setTransfer('')
      setAccommodation('')
      setMeals(['Breakfast'])
      setActivities([])
      setNotes('')
    }
  }, [isOpen, mode, initialDay])

  const toggleMeal = (meal: string) => {
    setMeals((prev) =>
      prev.includes(meal) ? prev.filter((m) => m !== meal) : [...prev, meal],
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError('Day title is required.')
      return
    }
    setSaving(true)
    try {
      await onSave({
        id: mode === 'edit' && initialDay ? initialDay.id : makeId('day'),
        day: mode === 'edit' && initialDay ? initialDay.day : nextDayNumber,
        title: title.trim(),
        location: location.trim(),
        description: description.trim(),
        transfer: transfer.trim() || null,
        meals,
        activities: activities.filter((a) => a.text.trim().length > 0),
        accommodation: accommodation.trim() || null,
        notes: notes.trim() || null,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save itinerary day.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        mode === 'edit' && initialDay
          ? `Edit Day ${String(initialDay.day).padStart(2, '0')}: ${initialDay.title}`
          : `Add Day ${String(nextDayNumber).padStart(2, '0')}`
      }
      subtitle={`Package: ${packageTitle}`}
      maxWidth="2xl"
      footer={
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="itinerary-day-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : mode === 'edit' ? 'Save Day' : 'Add Day to Itinerary'}</span>
          </button>
        </div>
      }
    >
      <form id="itinerary-day-form" onSubmit={handleSubmit} className="space-y-4 text-xs text-[#29271F]">
        {error && (
          <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-4 py-2.5 text-xs text-[#A33E32]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Day Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Arrival & Backwater Houseboat"
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Location / Sector
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Kochi to Alappuzha"
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
            Day Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the rhythm of the day, key sights, and pace..."
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-3 text-xs leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Transfer Details (Optional)
            </label>
            <input
              type="text"
              value={transfer}
              onChange={(e) => setTransfer(e.target.value)}
              placeholder="e.g., Private AC vehicle / Scenic train"
              className="w-full rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Overnight Stay (Optional)
            </label>
            <input
              type="text"
              value={accommodation}
              onChange={(e) => setAccommodation(e.target.value)}
              placeholder="e.g., Comfort boutique hotel in Lucerne"
              className="w-full rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-2">
            Included Meals
          </span>
          <div className="flex flex-wrap gap-4">
            {MEAL_OPTIONS.map((m) => (
              <label key={m} className="inline-flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={meals.includes(m)}
                  onChange={() => toggleMeal(m)}
                  className="h-4 w-4 accent-[#647332]"
                />
                <span>{m}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Scheduled Activities */}
        <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
              Planned Sightseeing & Activities ({activities.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setActivities((prev) => [...prev, { id: makeId('act'), text: '' }])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#647332] px-2.5 py-1 text-[11px] font-semibold text-[#FFFDFC]"
            >
              <Plus className="h-3 w-3" />
              <span>Add Activity</span>
            </button>
          </div>
          {activities.map((act, idx) => (
            <div key={act.id} className="flex items-center gap-2">
              <input
                type="text"
                value={act.text}
                onChange={(e) =>
                  setActivities((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, text: e.target.value } : a)),
                  )
                }
                placeholder="e.g., Sunset lagoon cruise"
                className="flex-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setActivities((prev) => prev.filter((_, i) => i !== idx))
                }
                className="rounded-lg p-1 text-[#A33E32] hover:bg-[#FCF0ED]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
            Additional Planner Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Special timings, weather guidance, or optional upgrades..."
            className="w-full rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-2.5 text-xs"
          />
        </div>
      </form>
    </Drawer>
  )
}
