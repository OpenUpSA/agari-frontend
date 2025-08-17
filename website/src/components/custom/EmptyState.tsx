import * as React from 'react'

export interface EmptyStateProps {
  title?: string
  description?: string
  action?: React.ReactNode
  className?: string
  icon?: React.ReactNode
}

export function EmptyState({
  title = 'Nothing here yet',
  description = 'There is no data to display.',
  action,
  className = '',
  icon,
}: EmptyStateProps) {
  return (
    <div className={`flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 p-8 text-center dark:border-gray-700 ${className}`}>
      {icon ? <div className="mb-3 text-gray-400">{icon}</div> : null}
      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">{title}</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300 max-w-prose">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}