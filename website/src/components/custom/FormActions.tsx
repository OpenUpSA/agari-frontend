import * as React from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/utils/utils"

export interface FormActionsProps {
  saving?: boolean
  isDirty?: boolean
  onSave: () => void
  onReset: () => void
  primaryLabel?: string
  align?: "left" | "right" | "between"
  className?: string
}

export function FormActions({
  saving = false,
  isDirty = false,
  onSave,
  onReset,
  primaryLabel = "Save changes",
  align = "left",
  className = "",
}: FormActionsProps) {
  const justify =
    align === "right" ? "justify-end" : align === "between" ? "justify-between" : "justify-start"
  return (
    <div className={cn("flex items-center gap-3", justify, className)}>
      <Button
        onClick={onSave}
        disabled={!isDirty || saving}
        className="bg-[var(--primary)] hover:bg-[var(--hover-primary)] text-[var(--primary-foreground)] disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saving ? "Saving…" : primaryLabel}
      </Button>
      <Button variant="outline" onClick={onReset} disabled={!isDirty || saving}>
        Reset
      </Button>
    </div>
  )
}