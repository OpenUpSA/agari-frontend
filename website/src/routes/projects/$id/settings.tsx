import * as React from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { createFileRoute, useParams } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ProjectSettingsPanel, type ProjectSettingsForm } from '@/components/custom/project/ProjectSettingsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

type ProjectApi = {
  id: string
  name: string
  description: string
  status: 'draft' | 'active' | 'archived'
  owner: string
  createdAt: string
  allowUploads: boolean
  requireApproval: boolean
  notifyOnUpload: boolean
}

function mapToForm(p: ProjectApi): ProjectSettingsForm {
  return {
    allowUploads: !!p.allowUploads,
    requireApproval: !!p.requireApproval,
    notifyOnUpload: !!p.notifyOnUpload,
  }
}

function ProjectSettingsRoute() {
  const { id } = useParams({ from: '/projects/$id/settings' })

  const query = useQuery({
    queryKey: ['project', id],
    queryFn: async (): Promise<ProjectApi> => {
      const res = await axios.get(`http://localhost:3001/projects/${id}`)
      return res.data as ProjectApi
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (form: ProjectSettingsForm) => {
      const res = await axios.patch(`http://localhost:3001/projects/${id}`, form, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data as ProjectApi
    },
    onSuccess: () => {
      toast.success('Project settings saved')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Failed to save settings')
    },
  })

  if (query.isLoading) return <SettingsSkeleton />

  const initial = query.data ? mapToForm(query.data) : undefined

  return (
    <div className="space-y-4">
      <ProjectSettingsPanel
        projectId={id}
        initial={initial}
        saving={saveMutation.isPending}
        onSave={(data) => saveMutation.mutate(data)}
      />
    </div>
  )
}

export const Route = createFileRoute('/projects/$id/settings')({
  component: ProjectSettingsRoute,
})