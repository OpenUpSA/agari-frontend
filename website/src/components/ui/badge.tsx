import * as React from "react"
import { cn } from "@/utils/utils"

const badgeVariants = {
  draft: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200",
  secondary: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof badgeVariants
  status?: 'processing' | 'ready' | 'failed' | 'published' | 'draft'
}

function Badge({ className, variant, status, children, ...props }: BadgeProps) {
  const finalVariant = variant || (status === 'published' ? 'published' : 'draft')
  
  const isDraft = finalVariant === 'draft' || (status && status !== 'published')
  
  const icon = isDraft ? (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
      <path d="M16 22h2a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3"></path>
      <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
      <circle cx="8" cy="16" r="6"></circle>
      <path d="M9.5 17.5 8 16.25V14"></path>
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <path d="m9 11 3 3L22 4"></path>
    </svg>
  )
  
  const text = children || (isDraft ? 'Draft' : 'Published')
  
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
        badgeVariants[finalVariant],
        className
      )}
      {...props}
    >
      {icon}
      {text}
    </span>
  )
}

export { Badge, badgeVariants }