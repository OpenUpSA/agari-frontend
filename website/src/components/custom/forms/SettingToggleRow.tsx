import * as React from "react"
import { cn } from "@/utils/utils"

export interface SettingToggleRowProps {
  title: React.ReactNode
  description?: React.ReactNode
  control: React.ReactNode
  className?: string
}

export function SettingToggleRow({ title, description, control, className }: SettingToggleRowProps) {
  return (
    <div className={cn("flex items-center justify-between rounded-md border border-gray-200 p-4 dark:border-gray-800", className)}>
      <div>
        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{title}</div>
        {description ? <div className="text-xs text-gray-600 dark:text-gray-400">{description}</div> : null}
      </div>
      {control}
    </div>
  )
}