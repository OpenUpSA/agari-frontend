import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { PathogenGrid } from '@/components/custom/grid/presets/pathogen/PathogenGrid'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { projectService } from '@/services/projectService'
import { pathogenService } from '@/services/pathogenService'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'

export interface ProjectCasesScreenProps {
  projectId: string
}

export function ProjectCasesScreen({ projectId }: ProjectCasesScreenProps) {
  const projectQuery = useQuery({
    queryKey: ['project', projectId, 'details'],
    queryFn: () => projectService.getProject(projectId),
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const pathogenType: PathogenType | null = React.useMemo(() => {
    if (!projectQuery.data?.info?.pathogenId || !pathogensQuery.data) {
      return null
    }
    
    const result = pathogenService.getPathogenTypeFromId(
      projectQuery.data.info.pathogenId, 
      pathogensQuery.data
    )
    
    return result
  }, [projectQuery.data?.info?.pathogenId, pathogensQuery.data])

  const isLoading = projectQuery.isLoading || pathogensQuery.isLoading
  
  if (isLoading) {
    return <SettingsSkeleton loading={true} delay={250} />
  }
  
  if (!pathogenType) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4">
        <p className="text-sm text-red-800">
          Pathogen information is not yet available for this pathogen.
        </p>
      </div>
    )
  }
  
  return (
    <div className="py-2">
      <PathogenGrid 
        projectId={projectId}
        pathogenId={projectQuery.data?.info?.pathogenId}
        pathogenType={pathogenType}
        showRowSelection={true}
        additionalMust={[{term: {"status.keyword": "published"}}]}
      />
    </div>
  )
}
