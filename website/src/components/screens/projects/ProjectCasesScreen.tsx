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

  const studiesQuery = useQuery({
    queryKey: ['project', projectId, 'studies'],
    queryFn: () => projectService.listStudiesForProject(projectId),
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const query = useQuery({
    queryKey: ['project', projectId, 'cases'],
    queryFn: async (): Promise<CaseRow[]> => {
      try {
        const studies = studiesQuery.data || [];
        if (studies.length === 0) return [];
        
        const allCases: CaseRow[] = []
        
        const batchSize = 3;
        for (let i = 0; i < studies.length; i += batchSize) {
          const batch = studies.slice(i, i + batchSize);
          
          const batchPromises = batch.map(async (study) => {
            try {
              const analyses = await projectService.getStudyAnalyses(study.study_id);
              const studyCases: CaseRow[] = [];
              
              for (const analysis of analyses) {
                if (analysis.analysisState !== 'PUBLISHED') {
                  continue
                }
                
                if (analysis.samples && Array.isArray(analysis.samples) && analysis.samples.length > 0) {
                  analysis.samples.forEach((sample: any, index: number) => {
                    const caseRow = {
                      id: `${analysis.analysisId}-${sample.isolate_id || index}`,
                      isolate_id: sample.isolate_id || sample.specimen_collector_sample_id || 'Unknown',
                      study_id: sample.studyId || sample.study_id || study.study_id || 'Unknown',
                      sample_collection_date: sample.sample_collection_date || '',
                      geo_loc_name_country: (sample.geo_loc_name_country || 'Unknown').replace(/_/g, ' '),
                      lineage_clade_name: sample.lineage_clade_name || sample.lineage_name || sample.lineage || 'Unknown',
                      subject_age_at_time_of_specimen_collection: sample.host_age || sample.subject_age_at_time_of_specimen_collection || 0,
                      
                      ...sample,
                    }
                    studyCases.push(caseRow)
                  })
                }
              }
              
              return studyCases;
            } catch (error) {
              console.error(`Error processing study ${study.study_id}:`, error)
              return [];
            }
          });
          
          const batchResults = await Promise.all(batchPromises);
          batchResults.forEach(studyCases => {
            allCases.push(...studyCases);
          });
          
          if (i + batchSize < studies.length) {
            await new Promise(resolve => setTimeout(resolve, 50));
          }
        }
        
        return allCases
      } catch (error) {
        console.error('Error in query function:', error)
        return []
      }
    },
    enabled: !!studiesQuery.data,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
    refetchOnWindowFocus: false,
  })

  const pathogenType: PathogenType | null = React.useMemo(() => {
    if (!projectQuery.data?.info?.pathogenId || !pathogensQuery.data) {
      console.log('Pathogen debug: Missing pathogenId or pathogens data', {
        pathogenId: projectQuery.data?.info?.pathogenId,
        pathogensData: pathogensQuery.data
      })
      return null
    }
    
    console.log('Pathogen debug: Looking up pathogen', {
      pathogenId: projectQuery.data.info.pathogenId,
      availablePathogens: pathogensQuery.data.map(p => ({ id: p.id, name: p.name }))
    })
    
    const result = pathogenService.getPathogenTypeFromId(
      projectQuery.data.info.pathogenId, 
      pathogensQuery.data
    )
    
    if (!result) {
      const pathogen = pathogensQuery.data.find(p => p.id === projectQuery.data?.info?.pathogenId)
      console.log('Pathogen debug: No pathogen type found', {
        pathogenId: projectQuery.data?.info?.pathogenId,
        foundPathogen: pathogen,
        pathogenName: pathogen?.name
      })
    }
    
    return result
  }, [projectQuery.data?.info?.pathogenId, pathogensQuery.data])
  
  if (query.isLoading || projectQuery.isLoading || pathogensQuery.isLoading) {
    return <SettingsSkeleton />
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
      <ProjectCasesPanel 
        rows={query.data ?? []} 
        loading={query.isLoading}
        pathogenType={pathogenType}
        showRowSelection={true}
      />
    </div>
  )
}
