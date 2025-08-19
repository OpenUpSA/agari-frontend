import * as React from "react"
import { cn } from "@/utils/utils"

export interface InlineLoadingProps {
  children?: React.ReactNode
  className?: string
}

export function InlineLoading({ children = "Loading…", className }: InlineLoadingProps) {
  return <div className={cn("text-sm text-gray-600 dark:text-gray-300", className)}>{children}</div>
}