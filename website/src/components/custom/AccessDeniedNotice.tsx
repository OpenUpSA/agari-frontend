import * as React from 'react'

export interface AccessDeniedNoticeProps {
  title?: string
  message?: string
  className?: string
}

export function AccessDeniedNotice({
  title = "Access denied",
  message = "You don't have permission to view this section.",
  className = "",
}: AccessDeniedNoticeProps) {
  return (
    <div className={`container mx-auto px-4 sm:px-2 lg:px-8 py-6 ${className}`}>
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
        {title}
      </h1>
      <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
        {message}
      </div>
    </div>
  )
}