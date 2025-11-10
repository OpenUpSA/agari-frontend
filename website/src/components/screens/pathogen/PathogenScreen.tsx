import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useQuery } from '@tanstack/react-query'
import { PathogenPanel } from '@/components/custom/project/PathogenPanel'
import { projectService } from '@/services/projectService'
import { pathogenService } from '@/services/pathogenService'
import type { PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'

export interface PathogenScreenProps {
  pathogenSlug: string
}

const title = (slug: string) => {
  const m: Record<string, string> = {
    cholera: 'Cholera',
    tuberculosis: 'Tuberculosis',
    'covid-19': 'COVID-19',
    malaria: 'Malaria',
    'malaria-human': 'Malaria Human',
    'malaria-vector': 'Malaria Vector',
    'klebsiella-pneumoniae': 'Klebsiella pneumoniae',
    'klebsiella': 'Klebsiella pneumoniae',
    mpox: 'Mpox',
  }
  return m[slug] || slug
}

export function PathogenScreen({ pathogenSlug }: PathogenScreenProps) {
  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  const samplesQuery = useQuery({
    queryKey: ['pathogen', pathogenSlug, 'samples'],
    queryFn: async (): Promise<PathogenCaseRow[]> => {
      try {
        if (!pathogensQuery.data) {
          return [];
        }

        const pathogenSlugToId: Record<string, string> = {};
        
        pathogensQuery.data.forEach(pathogen => {
          const pathogenType = pathogenService.getPathogenTypeFromId(pathogen.id, pathogensQuery.data);
          
          if (pathogenType) {
            const slugMapping: Record<string, string> = {
              'sarscov2': 'covid-19',
              'cholera': 'cholera', 
              'klebsiella': 'klebsiella',
              'malaria_human': 'malaria-human',
              'malaria_vector': 'malaria-vector',
              'mpox': 'mpox',
            };
            
            const slug = slugMapping[pathogenType];
            if (slug) {
              pathogenSlugToId[slug] = pathogen.id;
            }
          }
        });

        const pathogenId = pathogenSlugToId[pathogenSlug];
        if (!pathogenId) {
          console.warn(`No pathogen ID found for slug: ${pathogenSlug}`);
          return [];
        }

        const samples = await projectService.getAllPublishedSamplesByPathogen(pathogenId);
        return samples;
      } catch (error) {
        console.error(`Failed to fetch samples for pathogen ${pathogenSlug}:`, error);
        return [];
      }
    },
    enabled: !!pathogensQuery.data,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })

  return (
    <Tabs defaultValue="samples">
      <div className="bg-white dark:bg-slate-900">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
              {title(pathogenSlug)}
            </h1>
          </div>
          <TabsList>
            <TabsTrigger value="dashboard">Map</TabsTrigger>
            <TabsTrigger value="samples">Isolates Table</TabsTrigger>
          </TabsList>
        </div>
      </div>
      <div className="container mx-auto p-4 sm:px-2 lg:p-8">
        <TabsContent value="dashboard">
          <div className="text-sm text-gray-600 dark:text-gray-300">Map coming soon.</div>
        </TabsContent>
        <TabsContent value="samples">
          <div className="py-2">
            <PathogenPanel 
              pathogenSlug={pathogenSlug}
              rows={samplesQuery.data ?? []} 
              loading={pathogensQuery.isLoading || samplesQuery.isLoading} 
            />
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}