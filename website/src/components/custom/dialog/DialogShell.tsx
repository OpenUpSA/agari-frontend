import * as React from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/utils/utils"

export interface DialogShellProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  busy?: boolean
  maxWidthClassName?: string
  className?: string
  footer?: React.ReactNode
  children?: React.ReactNode
  showCloseButton?: boolean
}

export function DialogShell({
  open,
  onOpenChange,
  title,
  description,
  busy = false,
  maxWidthClassName = "sm:max-w-[560px]",
  className,
  footer,
  children,
  showCloseButton = true,
}: DialogShellProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className={cn(maxWidthClassName, className)} showCloseButton={showCloseButton}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="py-2">{children}</div>
        {footer ? <DialogFooter className="pt-10 flex flex-col sm:flex-row sm:justify-end gap-2">{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  )
}