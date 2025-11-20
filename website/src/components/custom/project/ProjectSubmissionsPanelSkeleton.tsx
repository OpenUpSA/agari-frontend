import * as React from 'react'
import { Package, FileText } from 'lucide-react'

export const ProjectSubmissionsPanelSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Policy section skeleton */}
      <div className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
        <div className="h-6 w-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse flex-shrink-0 mt-1"></div>
        <div className="flex-1">
          <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32 mb-2"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full"></div>
        </div>
      </div>
      
      {/* Main submissions panel skeleton */}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900 w-full">
        {/* Header skeleton */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
          
          <div className="flex items-center gap-4">
            {/* Sort dropdown skeleton */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
            {/* New submission button skeleton */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-36"></div>
          </div>
        </div>

        {/* Submissions list skeleton */}
        <div className="p-6 space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div 
              key={i}
              className="border border-gray-200 dark:border-gray-800 rounded-lg p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {/* Submission name */}
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-64 mb-2"></div>
                  {/* Last modified text */}
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-80"></div>
                </div>
                
                <div className="flex items-center gap-4">
                  {/* Status badge */}
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse w-16"></div>
                  {/* File count */}
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gray-300 dark:text-gray-600" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-12"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const ProjectSubmissionsPanelEmptySkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Policy section skeleton */}
      <div className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
        <div className="h-6 w-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse flex-shrink-0 mt-1"></div>
        <div className="flex-1">
          <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32 mb-2"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full"></div>
        </div>
      </div>
      
      {/* Main submissions panel skeleton */}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900 w-full">
        {/* Header skeleton */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
          
          <div className="flex items-center gap-4">
            {/* Sort dropdown skeleton */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-48"></div>
            {/* New submission button skeleton */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-36"></div>
          </div>
        </div>

        {/* Empty state skeleton */}
        <div className="p-6">
          <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg bg-slate-50 dark:bg-slate-900/50">
            <Package className="h-10 w-10 text-gray-300 dark:text-gray-600 mb-3" />
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-40 mb-2"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-64"></div>
          </div>
        </div>
      </div>
    </div>
  )
}
