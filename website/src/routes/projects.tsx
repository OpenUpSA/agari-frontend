import { createFileRoute } from '@tanstack/react-router'

function ProjectsPage() {
  return (
    <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Projects</h1>
      <div className="mt-6 text-sm text-gray-600 dark:text-gray-300">Projects content coming soon.</div>
    </div>
  )
}

export const Route = createFileRoute('/projects')({
  component: ProjectsPage,
})
