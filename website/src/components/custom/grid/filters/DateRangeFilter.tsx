import * as React from 'react'
import { Input } from '@/components/ui/input'
import type { DateRange } from './registry'

export function DateRangeFilter({
  label,
  value,
  onChange,
}: {
  label: string
  value: DateRange | undefined
  onChange: (v: DateRange | undefined) => void
}) {
  const fromStr = value?.from ? toInputDate(value.from) : ''
  const toStr = value?.to ? toInputDate(value.to) : ''

  return (
    <div className="flex items-center gap-2">
      <Input
        type="date"
        aria-label={`${label} from`}
        value={fromStr}
        onChange={(e) => {
          const v = e.target.value ? new Date(e.target.value) : undefined
          onChange({ from: v, to: value?.to })
        }}
        className="h-9 w-[140px]"
      />
      <span className="text-gray-500 dark:text-gray-400">–</span>
      <Input
        type="date"
        aria-label={`${label} to`}
        value={toStr}
        onChange={(e) => {
          const v = e.target.value ? new Date(e.target.value) : undefined
          if (!value?.from && !v) onChange(undefined)
          else onChange({ from: value?.from, to: v })
        }}
        className="h-9 w-[140px]"
      />
    </div>
  )
}

function toInputDate(d: Date): string {
  const year = d.getFullYear()
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}