import * as React from 'react'

export const ProfileScreenSkeleton: React.FC = () => {
  return (
    <>
      {/* Header section skeleton */}
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-[1440px] mx-auto px-6">
          <div className="py-6 flex justify-between items-start">
            <div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48 mb-3"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-80"></div>
            </div>
            <div className="h-9 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-28"></div>
          </div>
        </div>
      </div>

      {/* Main content skeleton */}
      <div className="max-w-[1440px] mx-auto px-6 py-8">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-8">
          <div className="flex items-start gap-6">
            {/* Profile avatar skeleton */}
            <div className="w-32 h-32 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse flex-shrink-0"></div>
            
            {/* Profile information skeleton */}
            <div className="flex-1">
              <div className="space-y-2">
                {/* Name and email */}
                <div>
                  <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-64 mb-2"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-72"></div>
                </div>
                
                {/* Organization name */}
                <div className="pt-1">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
                </div>
                
                {/* Role badges */}
                <div className="flex items-center gap-2 flex-wrap pt-2">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse w-20"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse w-24"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse w-16"></div>
                </div>
                
                {/* About section */}
                <div className="pt-4">
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16 mb-3"></div>
                  <div className="space-y-2 max-w-2xl">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-5/6"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-4/5"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
