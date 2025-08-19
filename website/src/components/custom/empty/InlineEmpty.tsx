import * as React from "react"
import { cn } from "@/utils/utils"

export interface InlineEmptyProps {
  children?: React.ReactNode
  className?: string
}

export function InlineEmpty({ children = "No data available.", className }: InlineEmptyProps) {
  return <div className={cn("text-sm text-gray-600 dark:text-gray-300", className)}>{children}</div>
}