import * as React from 'react'
import { Outlet, createFileRoute, useParams, Link, useLocation, useNavigate } from '@tanstack/react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { ProjectTabs } from '@/components/custom/project/ProjectTabs'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { projectService, type ProjectResponse } from '@/services/projectService'
import { pathogenService } from '@/services/pathogenService'
import { folioApi } from '@/utils/apiClient'
import { usePermissions } from '@/hooks/usePermissions'
import { toast } from 'sonner'

// UAT RBAC-07: shown when a user lands on a project, or a project area, they
// can no longer reach (typically after a role was removed mid-session).
const ACCESS_CHANGED_TOAST = {
  id: 'project-access-changed',
  title: 'Your access to this project has changed',
  description: 'You no longer have access to that page. Contact a project administrator if you think this is a mistake.',
}

function ProjectLayout() {
  const { id } = useParams({ from: '/projects/$id' })
  const location = useLocation()
  const queryClient = useQueryClient()
  
  const navigate = useNavigate()
  const permissions = usePermissions()

  const isSubmissionDetailRoute = location.pathname.includes('/submission/')

  const query = useQuery({
    queryKey: ['study', id],
    queryFn: async (): Promise<ProjectResponse> => {
      return await projectService.getProject(id)
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  React.useEffect(() => {
    if (!id) return;

    const prefetchCriticalData = async () => {
      try {
        queryClient.prefetchQuery({
          queryKey: ['pathogens'],
          queryFn: () => pathogenService.getPathogens(),
          staleTime: 30 * 60 * 1000,
        });

        queryClient.prefetchQuery({
          queryKey: ['project', id, 'details'],
          queryFn: () => projectService.getProject(id),
          staleTime: 10 * 60 * 1000,
        });

        setTimeout(() => {
          queryClient.prefetchQuery({
            queryKey: ['project', id, 'studies'],
            queryFn: () => projectService.listStudiesForProject(id),
            staleTime: 10 * 60 * 1000,
          }).catch(console.warn);
        }, 100);

        setTimeout(() => {
          queryClient.prefetchQuery({
            queryKey: ['project', id, 'submissions'],
            queryFn: async () => {
              try {
                const response = await folioApi.listSubmissions2(id);
                if (!response.ok) return [];
                const data = await response.json();
                return Array.isArray(data) ? data : data.submissions || [];
              } catch (error) {
                return [];
              }
            },
            staleTime: 5 * 60 * 1000,
          }).catch(console.warn);
        }, 500);
        
      } catch (error) {
      }
    };

    prefetchCriticalData();
  }, [id, queryClient]);

  // Where the current page needs more than the user now holds, send them back
  // to Projects and say why, instead of leaving a broken or stale page open.
  const projectOrgId = query.data?.organization
  const accessLost = React.useMemo(() => {
    if (query.error) {
      return /not found|access denied/i.test(query.error.message)
    }
    if (!query.data || !permissions.ready) return false
    const path = location.pathname
    if (path.includes('/submissions') || path.includes('/submission/')) {
      return !(
        permissions.canViewOwnSubmissions(id, projectOrgId) ||
        permissions.canViewAllSubmissions(id, projectOrgId)
      )
    }
    if (path.endsWith('/settings')) {
      return !permissions.canManageProjectSettings(id, projectOrgId)
    }
    return false
  }, [query.error, query.data, permissions, location.pathname, id, projectOrgId])

  React.useEffect(() => {
    if (!accessLost) return
    toast.error(ACCESS_CHANGED_TOAST.title, {
      id: ACCESS_CHANGED_TOAST.id,
      description: ACCESS_CHANGED_TOAST.description,
    })
    navigate({ to: '/projects', replace: true })
  }, [accessLost, navigate])

  if (query.isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <SettingsSkeleton loading={true} delay={250} />
        </div>
      </div>
    )
  }

  if (query.error) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center py-12">
            <p className="text-red-500">Unable to load project</p>
            <p className="text-gray-500 mt-2">This project may not exist or you don't have permission to view it.</p>
          </div>
        </div>
      </div>
    )
  }

  if (!query.data) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center py-12">
            <p className="text-gray-500">No project data available.</p>
          </div>
        </div>
      </div>
    )
  }

  const project = query.data

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className={isSubmissionDetailRoute ? 'max-w-[1440px] mx-auto px-6 py-7' : 'max-w-[1440px] mx-auto px-6 py-6'}>
        {!isSubmissionDetailRoute && (
          <>
            {/* Breadcrumb */}
            <nav 
              aria-label="breadcrumb" 
              className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 mb-4"
            >
              <Link 
                to="/projects" 
                className="hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              >
                Projects
              </Link>
              <ChevronRight className="h-4 w-4 shrink-0" />
              <span className="font-medium text-gray-700 dark:text-gray-200">{project.name}</span>
            </nav>

            {/* Project Header */}
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {project.name}
              </h1>
              {project.description && (
                <p className="text-gray-600 dark:text-gray-400">
                  {project.description}
                </p>
              )}
            </div>

            {/* Tabs */}
            <div className="mb-6">
              <ProjectTabs 
                projectId={id} 
                projectOrgId={project.organization}
              />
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
