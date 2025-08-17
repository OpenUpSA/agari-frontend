import * as React from 'react'
import axios from 'axios'
import { createFileRoute, useParams } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ProjectCasesPanel, type CaseRow } from '@/components/custom/project/ProjectCasesPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

function ProjectCasesRoute() {
  const { id } = useParams({ from: '/projects/$id/cases' })

  const query = useQuery({
    queryKey: ['project', id, 'cases'],
    queryFn: async (): Promise<CaseRow[]> => {
      const res = await axios.get(`http://localhost:3001/projects/${id}/cases`)
      return (res.data?.cases ?? []) as CaseRow[]
    },
  })

  if (query.isLoading) return <SettingsSkeleton />

  return <ProjectCasesPanel projectId={id} rows={query.data ?? []} loading={query.isLoading} />
}

export const Route = createFileRoute('/projects/$id/cases')({
  component: ProjectCasesRoute,
})