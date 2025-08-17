import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'

export function NumberRangeFilter({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: [number, number]
  min: number
  max: number
  step?: number
  onChange: (v: [number, number]) => void
}) {
  const [from, to] = value

  const setFrom = (val: string) => {
    const n = Number(val)
    if (Number.isNaN(n)) return
    const clamped = clamp(n, min, max)
    onChange([Math.min(clamped, to), to])
  }

  const setTo = (val: string) => {
    const n = Number(val)
    if (Number.isNaN(n)) return
    const clamped = clamp(n, min, max)
    onChange([from, Math.max(from, clamped)])
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        aria-label={`${label} min`}
        value={Number.isFinite(from) ? from : ''}
        onChange={(e) => setFrom(e.target.value)}
        className="h-9 w-[100px]"
      />
      <span className="text-gray-500 dark:text-gray-400">–</span>
      <Input
        type="number"
        aria-label={`${label} max`}
        value={Number.isFinite(to) ? to : ''}
        onChange={(e) => setTo(e.target.value)}
        className="h-9 w:[100px] w-[100px]"
      />
      <div className="min-w-[200px] max-w-[260px]">
        <Slider
          value={[from, to]}
          min={min}
          max={max}
          step={step}
          onValueChange={(vals) => {
            const f = clamp(vals[0] ?? min, min, max)
            const t = clamp(vals[1] ?? max, min, max)
            onChange([Math.min(f, t), Math.max(f, t)])
          }}
        />
      </div>
    </div>
  )
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n))
}