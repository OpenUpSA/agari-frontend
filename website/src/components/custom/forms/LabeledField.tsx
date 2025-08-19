import * as React from "react"
import { cn } from "@/utils/utils"

export interface LabeledFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label: React.ReactNode
  htmlFor?: string
  helpText?: React.ReactNode
  required?: boolean
  children: React.ReactNode
}

export function LabeledField({
  label,
  htmlFor,
  helpText,
  required = false,
  children,
  className,
  ...props
}: LabeledFieldProps) {
  return (
    <div className={cn("space-y-2", className)} {...props}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-gray-900 dark:text-gray-100">
        {label}
        {required ? <span className="ml-1 text-red-600">*</span> : null}
      </label>
      {children}
      {helpText ? (
        <p className="text-xs text-gray-500 dark:text-gray-400">{helpText}</p>
      ) : null}
    </div>
  )
}