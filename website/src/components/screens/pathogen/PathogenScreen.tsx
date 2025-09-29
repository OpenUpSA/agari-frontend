import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useQuery } from '@tanstack/react-query'
import { PathogenPanel, type PathogenSampleRow } from '@/components/custom/project/PathogenPanel'
import { arrangerService } from '@/services/arrangerService'

export interface PathogenScreenProps {
  pathogenSlug: string
}

const title = (slug: string) => {
  const m: Record<string, string> = {
    cholera: 'Cholera',
    tuberculosis: 'Tuberculosis',
    'covid-19': 'COVID-19',
    malaria: 'Malaria',
    'klebsiella-pneumoniae': 'Klebsiella pneumoniae',
    mpox: 'Mpox',
  }
  return m[slug] || slug
}

export function PathogenScreen({ pathogenSlug }: PathogenScreenProps) {
  const samplesQuery = useQuery({
    queryKey: ['pathogen', pathogenSlug, 'samples'],
    queryFn: async (): Promise<PathogenSampleRow[]> => {
      try {
        const response = await arrangerService.getCases({
          studyId: pathogenSlug,
          page: 1,
          pageSize: 1000,
        });
        
        return response.rows;
      } catch (error) {
        console.error(`Failed to fetch samples for pathogen ${pathogenSlug}:`, error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })

  return (
    <Tabs defaultValue="samples">
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
              {title(pathogenSlug)}
            </h1>
          </div>
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="samples">Isolates Table</TabsTrigger>
          </TabsList>
        </div>
      </div>
      <div className="container mx-auto p-4 sm:px-2 lg:p-8">
        <TabsContent value="dashboard">
          <div className="text-sm text-gray-600 dark:text-gray-300">Dashboard coming soon.</div>
        </TabsContent>
        <TabsContent value="samples">
          <div className="py-2">
            <PathogenPanel 
              pathogenSlug={pathogenSlug}
              rows={samplesQuery.data ?? []} 
              loading={samplesQuery.isLoading} 
            />
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}