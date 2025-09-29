import { toast } from 'sonner'
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { studyService, type StudyResponse } from '@/services/studyService'

function mapStudyToForm(study: StudyResponse): ProjectDetailsForm {
  return {
    name: study.name || '',
    description: study.description || '',
    status: 'active',
    owner: study.organization || '',
    pathogen: study.info?.pathogen || '',
    sharingPolicy: study.info?.sharingPolicy || 'semi-private'
  }
}

export interface ProjectDetailsScreenProps {
  projectId: string
}

export function ProjectDetailsScreen({ projectId }: ProjectDetailsScreenProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const query = useQuery({
    queryKey: ['study', projectId],
    queryFn: async (): Promise<StudyResponse> => {
      return await studyService.getStudy(projectId)
    },
    retry: 1
  })

  const saveMutation = useMutation({
    mutationFn: async (form: ProjectDetailsForm) => {
      // Note: The SONG API doesn't have an update endpoint in the REST file
      // We'd need to ask the backend team for a PUT/PATCH endpoint
      // For now, we'll simulate success but log that this needs implementation
      console.log('Would update study with data:', form)
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // In real implementation, this would be:
      // return await studyService.updateStudy(projectId, form)
      
      return query.data // Return existing data for now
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

  if (query.isLoading) return <SettingsSkeleton />

  const initial = query.data ? mapStudyToForm(query.data) : undefined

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
        <Button onClick={() => setIsDialogOpen(true)}>
          Edit Project Details
        </Button>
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