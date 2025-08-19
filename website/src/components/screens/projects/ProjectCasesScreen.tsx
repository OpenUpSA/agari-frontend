import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { ProjectCasesPanel, type CaseRow } from '@/components/custom/project/ProjectCasesPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

export interface ProjectCasesScreenProps {
  projectId: string
}

export function ProjectCasesScreen({ projectId }: ProjectCasesScreenProps) {
  const query = useQuery({
    queryKey: ['project', projectId, 'cases'],
    queryFn: async (): Promise<CaseRow[]> => {
      const res = await axios.get(`http://localhost:3001/projects/${projectId}/cases`)
      return (res.data?.cases ?? []) as CaseRow[]
    },
  })

  if (query.isLoading) return <SettingsSkeleton />

  return <ProjectCasesPanel projectId={projectId} rows={query.data ?? []} loading={query.isLoading} />
}