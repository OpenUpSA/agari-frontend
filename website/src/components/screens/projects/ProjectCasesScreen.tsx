import { useQuery } from '@tanstack/react-query'
import { ProjectCasesPanel, type CaseRow } from '@/components/custom/project/ProjectCasesPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { projectService } from '@/services/projectService'

export interface ProjectCasesScreenProps {
  projectId: string
}

export function ProjectCasesScreen({ projectId }: ProjectCasesScreenProps) {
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
                    isolateId: sample.isolate_id || sample.specimen_collector_sample_id || 'Unknown',
                    studyId: sample.studyId || analysis.studyId || analysis.study_id || study.study_id,
                    collectionDate: sample.sample_collection_date || '',
                    country: (sample.geo_loc_name_country || 'Unknown').replace(/_/g, ' '),
                    lineageName: sample.lineage_clade_name || sample.lineage_name || sample.lineage || 'Unknown',
                    subjectAge: sample.host_age || 0,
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

  if (query.isLoading) return <SettingsSkeleton />

  return (
    <div className="py-2">
      <ProjectCasesPanel 
        projectId={projectId} 
        rows={query.data ?? []} 
        loading={query.isLoading} 
      />
    </div>
  )
}