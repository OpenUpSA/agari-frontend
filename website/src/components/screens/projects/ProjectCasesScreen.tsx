import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { PathogenGrid as ProjectCasesPanel } from '@/components/custom/grid/presets/pathogen/PathogenGrid'
import type { PathogenCaseRow as CaseRow } from '@/components/custom/grid/pathogenColumns/types'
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
    staleTime: 5 * 60 * 1000,
  })

  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 10 * 60 * 1000,
  })

  const query = useQuery({
    queryKey: ['project', projectId, 'cases'],
    queryFn: async (): Promise<CaseRow[]> => {
      try {
        const studies = await projectService.listStudiesForProject(projectId)
        const allCases: CaseRow[] = []
        
        for (const study of studies) {
          try {
            const analyses = await projectService.getStudyAnalyses(study.study_id)
            
            for (const analysis of analyses) {
              if (analysis.analysisState !== 'PUBLISHED') {
                continue
              }
              
              if (analysis.samples && Array.isArray(analysis.samples) && analysis.samples.length > 0) {
                analysis.samples.forEach((sample: any, index: number) => {
                  const caseRow = {
                    id: `${analysis.analysisId}-${sample.isolate_id || index}`,
                    isolate_id: sample.isolate_id || sample.specimen_collector_sample_id || 'Unknown',
                    study_id: study.study_id || 'Unknown',
                    sample_collection_date: sample.sample_collection_date || '',
                    geo_loc_name_country: (sample.geo_loc_name_country || 'Unknown').replace(/_/g, ' '),
                    lineage_clade_name: sample.lineage_clade_name || sample.lineage_name || sample.lineage || 'Unknown',
                    subject_age_at_time_of_specimen_collection: sample.host_age || sample.subject_age_at_time_of_specimen_collection || 0,
                    
                    ...sample,
                  }
                  allCases.push(caseRow)
                })
              }
            }
          } catch (error) {
            console.error(`Error processing study ${study.study_id}:`, error)
            continue
          }
        }
        
        return allCases
      } catch (error) {
        console.error('Error in query function:', error)
        return []
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: 2,
  })

  const pathogenType: PathogenType = React.useMemo(() => {
    if (!projectQuery.data?.info?.pathogenId || !pathogensQuery.data) {
      return 'sarscov2' // fallback only when data not available
    }
    return pathogenService.getPathogenTypeFromId(
      projectQuery.data.info.pathogenId, 
      pathogensQuery.data
    )
  }, [projectQuery.data?.info?.pathogenId, pathogensQuery.data])

  if (query.isLoading || projectQuery.isLoading || pathogensQuery.isLoading) {
    return <SettingsSkeleton />
  }

  return (
    <div className="py-2">
      <ProjectCasesPanel 
        rows={query.data ?? []} 
        loading={query.isLoading}
        pathogenType={pathogenType}
        showRowSelection={true}
      />
    </div>
  )
}
