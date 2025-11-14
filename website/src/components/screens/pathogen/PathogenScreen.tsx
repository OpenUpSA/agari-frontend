import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useQuery } from '@tanstack/react-query'
import { PathogenPanel } from '@/components/custom/project/PathogenPanel'
import { pathogenService } from '@/services/pathogenService'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'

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

const SLUG_TO_PATHOGEN_TYPE: Record<string, PathogenType> = {
  'cholera': 'cholera',
  'klebsiella': 'klebsiella',
  'klebsiella-pneumoniae': 'klebsiella',
  'covid-19': 'sarscov2',
  'sarscov2': 'sarscov2',
  'malaria-human': 'malaria_human',
  'malaria_human': 'malaria_human',
  'malaria-vector': 'malaria_vector',
  'malaria_vector': 'malaria_vector',
  'mpox': 'mpox',
}

export function PathogenScreen({ pathogenSlug }: PathogenScreenProps) {
  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  const pathogenType: PathogenType | null = SLUG_TO_PATHOGEN_TYPE[pathogenSlug] || null

  const pathogenId = React.useMemo(() => {
    if (!pathogensQuery.data || !pathogenType) {
      return null
    }
    const match = pathogensQuery.data.find((pathogen) => {
      const type = pathogenService.getPathogenTypeFromId(pathogen.id, pathogensQuery.data!)
      return type === pathogenType
    })
    return match?.id ?? null
  }, [pathogensQuery.data, pathogenType])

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
              pathogenId={pathogenId ?? undefined}
              loading={pathogensQuery.isLoading || !pathogenId}
            />
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}
