import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'

interface SettingsSkeletonProps {
  delay?: number
  loading?: boolean
}

export function SettingsSkeleton({ delay = 300, loading = true }: SettingsSkeletonProps) {
  const [showSkeleton, setShowSkeleton] = React.useState(false)

  React.useEffect(() => {
    if (!loading) {
      setShowSkeleton(false)
      return
    }

    const timer = setTimeout(() => {
      setShowSkeleton(true)
    }, delay)

    return () => clearTimeout(timer)
  }, [loading, delay])

  if (!loading || !showSkeleton) {
    return null
  }

  return (
    <div className="space-y-6">
      <HeaderSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </div>
  )
}

function HeaderSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-4 w-72" />
    </div>
  )
}

function CardSkeleton() {
  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  )
}
