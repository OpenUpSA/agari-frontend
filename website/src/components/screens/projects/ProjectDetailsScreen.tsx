import { toast } from 'sonner'
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { projectService, type ProjectResponse } from '@/services/projectService'
import { usePermissions } from '@/hooks/usePermissions'

function mapProjectToForm(project: ProjectResponse): ProjectDetailsForm {
  return {
    name: project.name || '',
    description: project.description || '',
    status: 'active',
    owner: project.organization || '',
    pathogen: project.info?.pathogen || '',
    privacy: project.privacy as 'public' | 'semi-private' | 'private' | undefined
  }
}

export interface ProjectDetailsScreenProps {
  projectId: string
}

export function ProjectDetailsScreen({ projectId }: ProjectDetailsScreenProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const permissions = usePermissions()

  const query = useQuery({
    queryKey: ['study', projectId],
    queryFn: async (): Promise<ProjectResponse> => {
      return await projectService.getProject(projectId)
    },
    retry: 1
  })

  const organisationId = query.data?.organization

  const canManageSettings = permissions.canManageProjectSettings(projectId, organisationId)

  const saveMutation = useMutation({
    mutationFn: async (form: ProjectDetailsForm) => {
      if (!canManageSettings) {
        throw new Error('You do not have permission to edit project settings')
      }

      return await projectService.updateProject(projectId, {
        name: form.name,
        description: form.description,
        pathogen: form.pathogen,
        region: form.owner,
        privacy: form.privacy,
      });
    },
    onSuccess: () => {
      toast.success('Project details saved')
      query.refetch()
      setIsDialogOpen(false)
    },
    onError: (error: any) => {
      console.error('Save error:', error)
      toast.error(error?.message || 'Failed to save project')
    },
  })

  if (query.isLoading) return <SettingsSkeleton loading={query.isLoading} delay={250} />

  const initial = query.data ? mapProjectToForm(query.data) : undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            {query.data?.name || 'Project Details'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Study ID: {projectId}
          </p>
        </div>
        {canManageSettings && (
          <Button onClick={() => setIsDialogOpen(true)}>
            Edit Project Details
          </Button>
        )}
      </div>

      {query.error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-800">
          Failed to load project details: {(query.error as Error).message}
        </div>
      )}

      <ProjectDetailsPanel
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        projectId={projectId}
        initial={initial}
        saving={saveMutation.isPending}
        onSave={(data) => saveMutation.mutate(data)}
      />
    </div>
  )
}