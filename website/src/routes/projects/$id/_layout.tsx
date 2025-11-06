import * as React from 'react'
import { Outlet, createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectTabs } from '@/components/custom/project/ProjectTabs'

function ProjectLayout() {
  const { id } = useParams({ from: '/projects/$id/_layout' })

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
        Project
      </h1>

      <div className="mt-6">
        <ProjectTabs projectId={id} />
      </div>

      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/projects/$id/_layout')({
  component: ProjectLayout,
})
