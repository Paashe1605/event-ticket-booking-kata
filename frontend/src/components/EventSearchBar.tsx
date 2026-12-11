import { useState, type FormEvent } from 'react'
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'

import { useI18n } from '../context/I18nContext'
import type { EventSearchParams } from '../types'

interface EventSearchBarProps {
  onSearch: (filters: EventSearchParams) => void
  onReset: () => void
}

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  min_price: '',
  max_price: '',
  date_from: '',
  date_to: '',
}

export function EventSearchBar({ onSearch, onReset }: EventSearchBarProps) {
  const { t } = useI18n()
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const updateField = (key: keyof EventSearchParams, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(filters)
  }

  const handleReset = () => {
    setFilters(EMPTY_FILTERS)
    onReset()
  }

  const inputCls =
    'mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50'

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
            {t.filterName}
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name ?? ''}
            onChange={(e) => updateField('name', e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="filter-venue" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
            {t.filterVenue}
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue ?? ''}
            onChange={(e) => updateField('venue', e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="filter-category" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
            {t.filterCategory}
          </label>
          <select
            id="filter-category"
            value={filters.category ?? ''}
            onChange={(e) => updateField('category', e.target.value)}
            className={inputCls}
          >
            <option value="">{t.categoryAll}</option>
            <option value="concert">{t.catConcert}</option>
            <option value="conference">{t.catConference}</option>
            <option value="sports">{t.catSports}</option>
            <option value="theatre">{t.catTheatre}</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.98]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{t.searchBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.resetBtn}</span>
          </button>
          <button
            type="button"
            aria-expanded={showAdvanced}
            aria-label={t.toggleFilters}
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-3 grid gap-3 border-t border-zinc-200 pt-3 sm:grid-cols-2 lg:grid-cols-4 dark:border-zinc-800">
          <div>
            <label htmlFor="filter-min-price" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              {t.filterMinPrice}
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.min_price ?? ''}
              onChange={(e) => updateField('min_price', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              {t.filterMaxPrice}
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.max_price ?? ''}
              onChange={(e) => updateField('max_price', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="filter-date-from" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              {t.filterDateFrom}
            </label>
            <input
              id="filter-date-from"
              type="datetime-local"
              value={filters.date_from ?? ''}
              onChange={(e) => updateField('date_from', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="filter-date-to" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              {t.filterDateTo}
            </label>
            <input
              id="filter-date-to"
              type="datetime-local"
              value={filters.date_to ?? ''}
              onChange={(e) => updateField('date_to', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      )}
    </form>
  )
}
