import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'

interface OrganizationSettingsSkeletonProps {
  delay?: number
  loading?: boolean
}

export function OrganizationSettingsSkeleton({ delay = 300, loading = true }: OrganizationSettingsSkeletonProps) {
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
    <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
      {/* Navigation Skeleton */}
      <nav className="md:w-56">
        <div className="sticky top-24 space-y-1">
          <div className="space-y-2">
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        </div>
      </nav>

      {/* Main Content Skeleton */}
      <main className="flex-1 space-y-8 min-w-0">
        {/* Organization Configuration Section */}
        <OrganizationSectionSkeleton />
        
        {/* Members Section */}
        <MembersSectionSkeleton />
        
        {/* Activity Log Section */}
        <ActivitySectionSkeleton />
      </main>
    </div>
  )
}

function OrganizationSectionSkeleton() {
  return (
    <section className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800">
        <Skeleton className="h-7 w-32 mb-2" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Form Fields */}
      <div className="space-y-0 divide-y divide-gray-200 dark:divide-gray-800">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="px-6 py-6">
            <div className="flex justify-between items-start">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56" />
              </div>
              <Skeleton className="h-9 w-20" />
            </div>
          </div>
        ))}
        
        {/* Owner Section */}
        <div className="px-6 py-6">
          <div className="rounded-md border border-gray-200 dark:border-gray-700">
            <div className="p-4">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-full max-w-2xl" />
            </div>
            <div className="border-t border-gray-200 bg-slate-50 dark:border-gray-700 dark:bg-slate-800/50">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center space-x-4">
                  <Skeleton className="w-10 h-10 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
                <Skeleton className="h-9 w-32" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function MembersSectionSkeleton() {
  return (
    <section className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800">
        <Skeleton className="h-7 w-20 mb-2" />
        <Skeleton className="h-4 w-64" />
      </div>

      <div className="p-6 space-y-6">
        {/* Invite Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800">
            <div className="space-y-2 mb-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <Skeleton className="h-9 w-32" />
          </div>
          <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800">
            <div className="space-y-2 mb-4">
              <Skeleton className="h-5 w-56" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <Skeleton className="h-9 w-40" />
          </div>
        </div>

        {/* Members Table */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-visible">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                <th className="h-12 px-4 text-left">
                  <Skeleton className="h-4 w-12" />
                </th>
                <th className="h-12 px-4 text-left">
                  <Skeleton className="h-4 w-10" />
                </th>
                <th className="h-12 px-4 text-left">
                  <Skeleton className="h-4 w-12" />
                </th>
                <th className="h-12 px-4 text-right">
                  <Skeleton className="h-4 w-16" />
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
              {Array.from({ length: 5 }).map((_, index) => (
                <tr key={`member-skeleton-${index}`} className="animate-pulse">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <Skeleton className="w-4 h-4 rounded" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <Skeleton className="h-6 rounded-full w-16" />
                  </td>
                  <td className="p-4 text-right">
                    <Skeleton className="h-8 w-8 rounded ml-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function ActivitySectionSkeleton() {
  return (
    <section className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800">
        <Skeleton className="h-7 w-28 mb-2" />
        <Skeleton className="h-4 w-72" />
      </div>

      <div className="p-6 space-y-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-start space-x-3 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
            <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-64" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
