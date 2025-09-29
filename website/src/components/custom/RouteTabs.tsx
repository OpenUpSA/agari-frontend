import * as React from "react"
import { Link } from "@tanstack/react-router"

export interface RouteTabItem {
  value: string
  label: React.ReactNode
  to: string
}

export interface RouteTabsProps {
  active: string
  items: RouteTabItem[]
}

export function RouteTabs({ active, items }: RouteTabsProps) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-800 mb-3">
      <nav className="flex  overflow-x-auto">
        {items.map((item) => (
          <Link
            key={item.value}
            to={item.to}
            resetScroll={false}
            activeProps={{
              className: 'flex-shrink-0 -mb-px inline-flex items-center justify-center whitespace-nowrap border-b-3 px-2 py-3 text-sm font-medium transition-colors border-green-800 text-green-800 dark:border-green-600 dark:text-green-600'
            }}
            inactiveProps={{
              className: 'flex-shrink-0 -mb-px inline-flex items-center justify-center whitespace-nowrap border-b-3 px-2 py-3 text-sm font-medium transition-colors border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:text-gray-300'
            }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}