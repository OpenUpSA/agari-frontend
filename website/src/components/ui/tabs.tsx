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
    <div
      role="tablist"
      className={cn(
        'inline-flex h-10 items-center justify-center rounded-md bg-gray-100 dark:bg-gray-800 p-1 text-gray-500 dark:text-gray-400',
        className
      )}
    >
      {children}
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
        'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all',
        selected
          ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-50 shadow'
          : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50'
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
