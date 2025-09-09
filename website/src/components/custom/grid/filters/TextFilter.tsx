import * as React from 'react'
import { Input } from '@/components/ui/input'

export function TextFilter({
  label,
  value,
  onChange,
  placeholder,
  prefixIcon,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  prefixIcon?: React.ReactNode
}) {
  return (
    <div className="relative">
      {prefixIcon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2">
          {prefixIcon}
        </div>
      )}
      <Input
        placeholder={placeholder ?? `Filter ${label.toLowerCase()
        .replace('isolate id', 'isolate ID')
        .replace('study id', 'Study ID')
        .replace('sample id', 'sample IDs')}...`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-9 w-40 lg:w-48 ${prefixIcon ? 'pl-9' : ''}`}
      />
    </div>
  )
}