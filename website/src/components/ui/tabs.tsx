import React, { createContext, useContext, useId, useMemo, useState } from 'react'
import { cn } from '@/utils/utils'

type TabsCtx = {
  value: string
  setValue: (v: string) => void
  idBase: string
}
const C = createContext<TabsCtx | null>(null)
const useC = () => {
  const c = useContext(C)
  if (!c) throw new Error('Tabs context')
  return c
}

export function Tabs({ defaultValue, value: controlled, onValueChange, children }: {
  defaultValue: string
  value?: string
  onValueChange?: (v: string) => void
  children: React.ReactNode
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlled !== undefined
  const val = isControlled ? controlled : uncontrolled
  const setValue = (v: string) => {
    if (!isControlled) setUncontrolled(v)
    onValueChange?.(v)
  }
  const idBase = useId()
  const ctx = useMemo(() => ({ value: val, setValue, idBase }), [val])
  return <C.Provider value={ctx}>{children}</C.Provider>
}

export function TabsList({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-800">
      <nav
        role="tablist"
        className={cn('flex  overflow-x-auto', className)}
      >
        {children}
      </nav>
    </div>
  )
}

export function TabsTrigger({ value, children }: { value: string; children: React.ReactNode }) {
  const { value: active, setValue } = useC()
  const selected = active === value
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={() => setValue(value)}
      className={cn(
        'flex-shrink-0 -mb-px inline-flex items-center justify-center whitespace-nowrap border-b-3 px-3 py-3 text-sm font-medium transition-colors',
        selected
          ? 'border-green-800 text-green-800 dark:border-green-600 dark:text-green-600'
          : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:text-gray-300'
      )}
    >
      {children}
    </button>
  )
}

export function TabsContent({ value, className, children }: { value: string; className?: string; children: React.ReactNode }) {
  const { value: active } = useC()
  if (active !== value) return null
  return <div className={className}>{children}</div>
}