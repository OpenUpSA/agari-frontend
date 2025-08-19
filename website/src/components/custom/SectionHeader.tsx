import * as React from "react"
import { Text } from "@/components/custom"
import { cn } from "@/utils/utils"

export interface SectionHeaderProps {
  title: string
  description?: React.ReactNode
  className?: string
  titleClassName?: string
  descriptionClassName?: string
}

export function SectionHeader({
  title,
  description,
  className = "",
  titleClassName = "",
  descriptionClassName = "",
}: SectionHeaderProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <Text as="h3" variant="h3" className={cn("text-gray-900 dark:text-gray-50", titleClassName)}>
        {title}
      </Text>
      {description ? (
        <Text as="p" variant="body" className={cn("text-gray-600 dark:text-gray-300", descriptionClassName)}>
          {description}
        </Text>
      ) : null}
    </div>
  )
}