import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ChevronDown } from 'lucide-react'

/**
 * UI identical to MultiSelectFilter, semantics handled in registry (ANY-of on array cells).
 */
export function ArrayAnyFilter({
  label,
  options,
  value,
  onChange,
  placeholder,
  prefixIcon,
}: {
  label: string
  options: readonly string[]
  value: Set<string>
  onChange: (v: Set<string>) => void
  placeholder?: string
  prefixIcon?: React.ReactNode
}) {
  const [search, setSearch] = React.useState('')
  const selectedCount = value.size

  const displayLabel =
    selectedCount === 0
      ? (placeholder ?? label)
      : selectedCount === 1
        ? Array.from(value)[0]
        : `${selectedCount} selected`

  const filteredOptions = React.useMemo(() => {
    if (!search) return options
    const s = search.toLowerCase()
    return options.filter((o) => o.toLowerCase().includes(s))
  }, [options, search])

  const toggle = (opt: string) => {
    const next = new Set(value)
    if (next.has(opt)) next.delete(opt)
    else next.add(opt)
    onChange(next)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="justify-start text-left font-medium max-w-[140px]">
          {prefixIcon && <span className="mr-2">{prefixIcon}</span>}
          <span className="truncate pr-2">{displayLabel}</span>
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[220px] max-h-[60vh] overflow-y-auto p-0">
        <div className="sticky top-0 z-10 bg-white px-2 py-2 dark:bg-slate-900">
          <input
            aria-label={`Filter ${label}`}
            className="h-8 w-full rounded-md border border-gray-200 px-2 text-sm dark:border-gray-800 dark:bg-slate-900"
            placeholder={`Filter ${label.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="py-1">
          {filteredOptions.length === 0 ? (
            <DropdownMenuItem disabled>No results</DropdownMenuItem>
          ) : (
            filteredOptions.map((opt) => {
              const checked = value.has(opt)
              return (
                <DropdownMenuCheckboxItem
                  key={opt}
                  checked={checked}
                  onCheckedChange={() => toggle(opt)}
                  className="cursor-pointer"
                >
                  <Checkbox checked={checked} className="mr-2" />
                  <span className="truncate">{opt}</span>
                </DropdownMenuCheckboxItem>
              )
            })
          )}
        </div>
        {value.size > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="justify-center text-center cursor-pointer" onClick={() => onChange(new Set())}>
              Clear filters
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

