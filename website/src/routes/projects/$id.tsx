import * as React from 'react'
import { Outlet, createFileRoute, useParams, Link, useLocation } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { ProjectTabs } from '@/components/custom/project/ProjectTabs'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { studyService, type StudyResponse } from '@/services/studyService'

function ProjectLayout() {
  const { id } = useParams({ from: '/projects/$id' })
  const location = useLocation()
  
  const isSubmissionDetailRoute = location.pathname.includes('/submission/')

  const query = useQuery({
    queryKey: ['study', id],
    queryFn: async (): Promise<StudyResponse> => {
      return await studyService.getStudy(id)
    },
    retry: 1
  })

  if (query.isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <SettingsSkeleton />
        </div>
      </div>
    )
  }

  if (query.error) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center py-12">
            <p className="text-red-500">Error loading project. Please try again.</p>
          </div>
        </div>
      </div>
    )
  }

  const project = query.data!

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {!isSubmissionDetailRoute && (
          <>
            {/* Breadcrumb */}
            <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
              <Link to="/projects" className="hover:text-gray-900">
                Projects
              </Link>
              <ChevronRight className="h-4 w-4" />
              <span className="text-gray-900">{project.name}</span>
            </nav>

            {/* Project Header */}
            <div className="mb-6">
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
                {project.name}
              </h1>
              {project.description && (
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
                  {project.description}
                </p>
              )}
            </div>

            {/* Tabs */}
            <div className="mb-6">
              <ProjectTabs projectId={id} />
            </div>
          </>
        )}

        {/* Content */}
        <Outlet />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/projects/$id')({
  component: ProjectLayout,
})