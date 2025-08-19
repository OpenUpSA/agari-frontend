import * as React from "react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRouter } from "@tanstack/react-router"

export interface RouteTabItem {
  value: string
  label: React.ReactNode
  to: string
  params?: Record<string, string>
}

export interface RouteTabsProps {
  active: string
  items: RouteTabItem[]
  onBeforeNavigate?: (next: string) => void
}

export function RouteTabs({ active, items, onBeforeNavigate }: RouteTabsProps) {
  const router = useRouter()
  const onValueChange = (next: string) => {
    onBeforeNavigate?.(next)
    const item = items.find(i => i.value === next)
    if (!item) return
    router.navigate({ to: item.to as any, params: (item.params as any) ?? undefined })
  }
  return (
    <Tabs value={active} onValueChange={onValueChange}>
      <TabsList>
        {items.map(i => (
          <TabsTrigger key={i.value} value={i.value}>
            {i.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}