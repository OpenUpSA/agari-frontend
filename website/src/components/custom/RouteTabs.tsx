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
    <div className="mb-3">
      {/* The grey baseline is an inset shadow rather than a border so it sits
          inside the scroll box: the active tab's underline covers it without
          poking 1px out of the box, which made overflow-x-auto show a tiny
          vertical scrollbar. */}
      <nav className="flex overflow-x-auto shadow-[inset_0_-1px_0_0_var(--color-gray-200)] dark:shadow-[inset_0_-1px_0_0_var(--color-gray-800)]">
        {items.map((item) => (
          <Link
            key={item.value}
            to={item.to}
            resetScroll={false}
            activeProps={{
              className: 'flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-3 px-2 py-3 text-sm font-medium transition-colors border-green-800 text-green-800 dark:border-green-600 dark:text-green-600'
            }}
            inactiveProps={{
              className: 'flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-3 px-2 py-3 text-sm font-medium transition-colors border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:text-gray-300'
            }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}