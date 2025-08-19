import * as React from "react"
import { cn } from "@/utils/utils"

export interface InfoRowProps {
  label: React.ReactNode
  value?: React.ReactNode
  href?: string
  valueClassName?: string
  className?: string
}

export function InfoRow({ label, value, href, valueClassName, className }: InfoRowProps) {
  const content = href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cn("text-blue-600 underline dark:text-blue-400", valueClassName)}>
      {value}
    </a>
  ) : (
    <span className={cn("font-mono text-gray-900 dark:text-gray-50", valueClassName)}>{value}</span>
  )
  return (
    <div className={cn("flex items-center justify-between rounded-md border border-gray-200 p-3 dark:border-gray-800", className)}>
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      {content}
    </div>
  )
}