import * as React from 'react'
import { Hash } from 'lucide-react'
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
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
        <Hash className="h-4 w-4" />
      </div>
      <Input
        placeholder={placeholder ?? `Filter ${label.toLowerCase()
        .replace('isolate id', 'isolate ID')
        .replace('study id', 'Study ID')
        .replace('sample id', 'sample IDs')}...`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-40 lg:w-48 border-gray-400 dark:border-gray-700 pl-9"
      />
    </div>
  )
}
