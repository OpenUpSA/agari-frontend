import * as React from "react"
import { cn } from "@/utils/utils"

export interface StatCardProps {
  label: React.ReactNode
  value: React.ReactNode
  className?: string
}

export function StatCard({ label, value, className }: StatCardProps) {
  return (
    <div className={cn("rounded-md border border-gray-200 p-3 dark:border-gray-800", className)}>
      <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <div className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-50">{value}</div>
    </div>
  )
}