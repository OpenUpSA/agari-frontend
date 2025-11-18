import * as React from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ChevronDown, Check, Search, X } from 'lucide-react'
import type { ColumnDef } from './useDataGrid'

export interface GridColumnManagerProps<T> {
  columns: ColumnDef<T>[]
  visibility: Record<string, boolean>
  setVisibility: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
  defaultVisibility: Record<string, boolean>
}

export function GridColumnManager<T>({
  columns,
  visibility,
  setVisibility,
  defaultVisibility,
}: GridColumnManagerProps<T>) {
  const [query, setQuery] = React.useState('')

  const grouped = React.useMemo(() => {
    const m = new Map<string, ColumnDef<T>[]>()
    for (const col of columns) {
      const key = col.group ?? 'Columns'
      if (!m.has(key)) m.set(key, [])
      m.get(key)!.push(col)
    }

    const entries = Array.from(m.entries()).map(([key, arr]) => [
      key,
      arr.sort((a, b) => {
        const aMandatory = a.showByDefault === true
        const bMandatory = b.showByDefault === true
        if (aMandatory && !bMandatory) return -1
        if (!aMandatory && bMandatory) return 1
        return String(a.header).localeCompare(String(b.header))
      }),
    ] as const)
    entries.sort((a, b) => a[0].localeCompare(b[0]))
    return entries
  }, [columns])

  const lower = query.toLowerCase()

  const isNonDefault = React.useMemo(() => {
    return Object.keys(defaultVisibility).some(
      (key) => visibility[key] !== defaultVisibility[key]
    )
  }, [visibility, defaultVisibility])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          Filter columns <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[280px] sm:w-[400px] md:w-[600px] lg:w-[900px] max-w-[95vw] max-h-[80vh] p-0">
        <div className="overflow-y-auto" style={{ maxHeight: '300px', minHeight: '200px' }}>
          <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search columns..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 md:gap-x-8 gap-y-4 md:gap-y-6">
              {grouped.map(([groupTitle, cols]) => {
                const filtered = cols.filter((c) => String(c.header).toLowerCase().includes(lower))
                if (filtered.length === 0) return null

                return (
                  <div key={groupTitle} className="space-y-3">
                    <h3 className="font-semibold text-gray-900 text-sm">{groupTitle}</h3>
                    <div className="space-y-3">
                      {filtered.map((col) => {
                        const isChecked = visibility[col.id] === true

                        const handleToggle = (event: React.MouseEvent | React.KeyboardEvent) => {
                          event.preventDefault()
                          event.stopPropagation()
                          setVisibility((prev) => ({ ...prev, [col.id]: !isChecked }))
                        }

                        const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
                          if (event.key === 'Enter' || event.key === ' ') handleToggle(event)
                        }

                        return (
                          <div
                            key={`${groupTitle}-${col.id}`}
                            className="flex items-center space-x-3 cursor-pointer group"
                            onClick={handleToggle}
                            onKeyDown={handleKeyDown}
                            role="checkbox"
                            aria-checked={isChecked}
                            tabIndex={0}
                          >
                            <div
                              className="relative w-4 h-4 rounded border-2 cursor-pointer transition-colors"
                              style={{
                                backgroundColor: isChecked ? '#166534' : 'white',
                                borderColor: isChecked ? '#166534' : '#d1d5db',
                              }}
                            >
                              {isChecked && (
                                <Check className="absolute h-4 w-4 text-white dark:bg-black" style={{ top: -2, left: -2, strokeWidth: 3 }} />
                              )}
                            </div>
                            <span className="text-sm text-gray-700 group-hover:text-gray-900 font-medium">{col.header}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-gray-200 p-4 bg-white">
          <div className="text-center">
            <button
              onClick={() => setVisibility({ ...defaultVisibility })}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 cursor-pointer transition-colors"
            >
              <X className="mr-2 h-4 w-4" />
              Reset to default
            </button>
          </div>
          {isNonDefault && (
            <p className="mt-2 text-xs text-gray-500">Custom column selections active</p>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
