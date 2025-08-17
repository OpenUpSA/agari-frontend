import * as React from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'

function ProjectsIndexRoute() {
  // Placeholder list; will be fetched from mock-service in a later step
  const demo = [
    { id: 'proj_1', name: 'Cholera Surveillance 2025' },
    { id: 'proj_2', name: 'COVID-19 Genomics Rollup' },
  ]

  return (
    <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Projects</h1>
      <div className="mt-6 grid gap-3">
        {demo.map((p) => (
          <Link
            key={p.id}
            to="/projects/$id/details"
            params={{ id: p.id }}
            className="rounded-md border border-gray-200 px-4 py-3 text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-slate-900"
          >
            {p.name}
          </Link>
        ))}
      </div>
    </div>
  )
}

export const Route = createFileRoute('/projects/')({
  component: ProjectsIndexRoute,
})