import * as React from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { createFileRoute, useParams } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

type ProjectApi = {
  id: string
  name: string
  description: string
  status: 'draft' | 'active' | 'archived'
  owner: string
  createdAt: string
}

function mapToForm(p: ProjectApi): ProjectDetailsForm {
  return {
    name: p.name ?? '',
    description: p.description ?? '',
    status: p.status ?? 'draft',
    owner: p.owner ?? '',
  }
}

function ProjectDetailsRoute() {
  const { id } = useParams({ from: '/projects/$id/details' })

  const query = useQuery({
    queryKey: ['project', id],
    queryFn: async (): Promise<ProjectApi> => {
      const res = await axios.get(`http://localhost:3001/projects/${id}`)
      return res.data as ProjectApi
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (form: ProjectDetailsForm) => {
      const res = await axios.patch(`http://localhost:3001/projects/${id}`, form, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data as ProjectApi
    },
    onSuccess: () => {
      toast.success('Project details saved')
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
        projectId={id}
        initial={initial}
        saving={saveMutation.isPending}
        onSave={(data) => saveMutation.mutate(data)}
      />
    </div>
  )
}

export const Route = createFileRoute('/projects/$id/details')({
  component: ProjectDetailsRoute,
})