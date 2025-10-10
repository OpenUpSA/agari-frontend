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
              if (analysis.analysisState === 'PUBLISHED') {
                if (analysis.samples && Array.isArray(analysis.samples) && analysis.samples.length > 0) {
                  analysis.samples.forEach((sample: any, index: number) => {
                    allCases.push({
                      id: `${analysis.analysisId}-${sample.isolate_id || sample.submitterSampleId || index}`,
                      isolateId: sample.isolate_id || sample.submitterSampleId || 'Unknown',
                      studyId: analysis.study_id || sample.study_id || study.study_id,
                      collectionDate: sample.sample_collection_date || '',
                      country: (sample.geo_loc_name_country || 'Unknown').replace(/_/g, ' '),
                      lineageName: sample.lineage_name || 'Unknown',
                      subjectAge: sample.host_age || 0,
                    })
                  })
                } else {
                  allCases.push({
                    id: `${analysis.analysisId}-${analysis.isolate_id || Date.now()}`,
                    isolateId: analysis.isolate_id || 'Unknown',
                    studyId: analysis.study_id || study.study_id,
                    collectionDate: analysis.sample_collection_date || '',
                    country: (analysis.geo_loc_name_country || 'Unknown').replace(/_/g, ' '),
                    lineageName: analysis.lineage_name || 'Unknown',
                    subjectAge: analysis.host_age || 0,
                  })
                }
              }
            }
          } catch (error) {
            continue
          }
        }
        
        return allCases
      } catch (error) {
        return []
      }
    },
    staleTime: 30000,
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