import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { ProjectLogPanel, type ActivityRow } from '@/components/custom/project/ProjectLogPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

export interface ProjectLogScreenProps {
  projectId: string
}

export function ProjectLogScreen({ projectId }: ProjectLogScreenProps) {
  const query = useQuery({
    queryKey: ['project', projectId, 'log'],
    queryFn: async (): Promise<ActivityRow[]> => {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}/log`)
      const rows = (res.data?.activity ?? []) as ActivityRow[]
      return rows
    },
  })

  if (query.isLoading) return <SettingsSkeleton loading={query.isLoading} delay={250} />

  return <ProjectLogPanel projectId={projectId} rows={query.data ?? []} loading={query.isLoading} />
}