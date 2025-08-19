import { useEffect, useMemo, useRef, useState } from 'react'

export interface UseFormStateOptions<T> {
  compare?: (a: T, b: T) => boolean
  resyncOnInitialChange?: boolean
}

export function useFormState<T extends object>(initial: T, options: UseFormStateOptions<T> = {}) {
  const { compare, resyncOnInitialChange = true } = options
  const lastInitialRef = useRef<T>(initial)
  const [baseline, setBaseline] = useState<T>(initial)
  const [form, setForm] = useState<T>(initial)
  const isEqual = useMemo(() => {
    if (compare) return compare
    return (a: T, b: T) => JSON.stringify(a) === JSON.stringify(b)
  }, [compare])
  useEffect(() => {
    if (!resyncOnInitialChange) return
    const prev = lastInitialRef.current
    const changed = !isEqual(prev, initial)
    if (changed) {
      lastInitialRef.current = initial
      setBaseline(initial)
      setForm(initial)
    }
  }, [initial, resyncOnInitialChange, isEqual])
  const isDirty = useMemo(() => !isEqual(form, baseline), [form, baseline, isEqual])
  const onChange = (patch: Partial<T>) => {
    setForm((prev) => ({ ...prev, ...patch }))
  }
  const onChangeNested = <K extends keyof T>(key: K, patch: Partial<T[K]>) => {
    setForm((prev) => ({
      ...prev,
      [key]: { ...(prev[key] as any), ...patch } as T[K],
    }))
  }
  const reset = () => setForm(baseline)
  const replace = (next: T) => setForm(next)
  const commit = () => setBaseline(form)
  return { form, setForm, baseline, setBaseline, isDirty, onChange, onChangeNested, reset, replace, commit }
}

export type UseFormStateReturn<T extends object> = ReturnType<typeof useFormState<T>>