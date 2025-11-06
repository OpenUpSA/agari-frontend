import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export function NumberRangeFilter({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  prefixIcon,
}: {
  label: string
  value: [number, number]
  min: number
  max: number
  step?: number
  onChange: (v: [number, number]) => void
  prefixIcon?: React.ReactNode
}) {

  const [from, to] = React.useMemo(() => {
    const [valueFrom, valueTo] = value

    if (valueFrom === 0 && valueTo === 0 && (min !== 0 || max !== 0)) {
      return [min, max]
    }

    return [
      Math.max(min, Math.min(max, valueFrom)),
      Math.max(min, Math.min(max, valueTo))
    ]
  }, [value, min, max])
  
  const [open, setOpen] = React.useState(false)
  
  const isFiltered = from !== min || to !== max
  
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
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9 min-w-[90px] max-w-[140px] justify-start font-medium"
        >
          {prefixIcon && <span className="mr-2">{prefixIcon}</span>}
          <span>{label}</span>
          {isFiltered && (
            <span className="ml-1 px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-800 rounded">
              {from === to ? `${from}` : `${from}–${to}`}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="start">
    <div className="p-4 space-y-4">
    <div className="flex items-center gap-2">
      <Input
        type="number"
        aria-label={`${label} min`}
        value={Number.isFinite(from) ? from : ''}
        onChange={(e) => setFrom(e.target.value)}
        className="h-9 w-[100px] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
      />
      <span className="text-gray-500 dark:text-gray-400">–</span>
      <Input
        type="number"
        aria-label={`${label} max`}
        value={Number.isFinite(to) ? to : ''}
        onChange={(e) => setTo(e.target.value)}
        className="h-9 w-[100px] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
      />
      </div>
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
  </DropdownMenuContent>
</DropdownMenu>
  )
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n))
}

