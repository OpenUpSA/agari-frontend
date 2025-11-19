import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'

interface ProjectSettingsSkeletonProps {
  delay?: number
  loading?: boolean
}

export function ProjectSettingsSkeleton({ delay = 300, loading = true }: ProjectSettingsSkeletonProps) {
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
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        </div>
      </nav>

      {/* Main Content Skeleton */}
      <main className="flex-1 space-y-8 min-w-0">
        {/* Project Details Section */}
        <ProjectDetailsSectionSkeleton />
        
        {/* Sharing Policy Section */}
        <SharingPolicySectionSkeleton />
        
        {/* Members Section */}
        <MembersSectionSkeleton />
        
        {/* Activity Log Section */}
        <ActivityLogSectionSkeleton />
      </main>
    </div>
  )
}

function ProjectDetailsSectionSkeleton() {
  return (
    <section className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800">
        <Skeleton className="h-7 w-20 mb-2" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Form Fields */}
      <div className="p-6 space-y-6">
        {/* Project Name */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
        
        {/* Project Description */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-24 w-full" />
        </div>
        
        {/* Pathogen */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-48" />
        </div>
        
        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    </section>
  )
}

function SharingPolicySectionSkeleton() {
  return (
    <section className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800">
        <Skeleton className="h-7 w-32 mb-2" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="p-6 space-y-4">
        {/* Policy Options */}
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Skeleton className="w-4 h-4 rounded-full mt-0.5" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          </div>
        ))}
        
        {/* Save Button */}
        <div className="pt-4">
          <Skeleton className="h-10 w-28" />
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
        <div className="flex justify-between items-start">
          <div>
            <Skeleton className="h-7 w-20 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
      </div>

      <div className="p-6">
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
              {Array.from({ length: 4 }).map((_, index) => (
                <tr key={`member-skeleton-${index}`} className="animate-pulse">
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Skeleton className="w-4 h-4 rounded" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-6 rounded-full w-16" />
                  </td>
                  <td className="px-6 py-4 text-right">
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

function ActivityLogSectionSkeleton() {
  return (
    <section className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-800">
        <div className="flex justify-between items-start">
          <div>
            <Skeleton className="h-7 w-28 mb-2" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
      </div>

      <div className="p-6">
        {/* Search and Filter */}
        <div className="flex gap-4 mb-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        
        {/* Activity Log Entries */}
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-start space-x-3 p-4 rounded-lg border border-gray-100 dark:border-gray-800">
              <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-64" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
