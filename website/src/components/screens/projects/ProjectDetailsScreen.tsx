import axios from 'axios'
import { toast } from 'sonner'
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

type ProjectApi = {
  id: string
  name: string
  description: string
  status: 'draft' | 'active' | 'archived'
  owner: string
  pathogen: string
  createdAt: string
}

function mapToForm(p: ProjectApi): ProjectDetailsForm {
  return {
    name: p.name ?? '',
    description: p.description ?? '',
    status: p.status ?? 'draft',
    owner: p.owner ?? '',
    pathogen: p.pathogen ?? '',
  }
}

export interface ProjectDetailsScreenProps {
  projectId: string
}

export function ProjectDetailsScreen({ projectId }: ProjectDetailsScreenProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(true)

  const query = useQuery({
    queryKey: ['project', projectId],
    queryFn: async (): Promise<ProjectApi> => {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}`)
      return res.data as ProjectApi
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (form: ProjectDetailsForm) => {
      const res = await axios.patch(`http://localhost:3001/projects/${projectId}`, form, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data as ProjectApi
    },
    onSuccess: () => {
      toast.success('Project details saved')
      query.refetch()
      setIsDialogOpen(false)
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Failed to save project')
    },
  })

  if (query.isLoading) return <SettingsSkeleton />

  const initial = query.data ? mapToForm(query.data) : undefined

  return (
    <div className="space-y-4">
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