import * as React from 'react'
import axios from 'axios'
import { createFileRoute, useParams } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ProjectLogPanel, type ActivityRow } from '@/components/custom/project/ProjectLogPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

function ProjectLogRoute() {
  const { id } = useParams({ from: '/projects/$id/log' })

  const query = useQuery({
    queryKey: ['project', id, 'log'],
    queryFn: async (): Promise<ActivityRow[]> => {
      const res = await axios.get(`http://localhost:3001/projects/${id}/log`)
      const rows = (res.data?.activity ?? []) as ActivityRow[]
      return rows
    },
  })

  if (query.isLoading) return <SettingsSkeleton />

  return <ProjectLogPanel projectId={id} rows={query.data ?? []} loading={query.isLoading} />
}

export const Route = createFileRoute('/projects/$id/log')({
  component: ProjectLogRoute,
})