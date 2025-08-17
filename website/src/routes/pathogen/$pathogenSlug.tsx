import { createFileRoute } from '@tanstack/react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const title = (slug: string) => {
  const m: Record<string, string> = {
    'cholera': 'Cholera',
    'tuberculosis': 'Tuberculosis',
    'covid-19': 'COVID-19',
    'malaria': 'Malaria',
  }
  return m[slug] || slug
}

function PathogenPage() {
  const { pathogenSlug } = Route.useParams()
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
            <TabsTrigger value="samples">Samples</TabsTrigger>
          </TabsList>
        </div>
      </div>
      <div className="container mx-auto p-4 sm:px-2 lg:p-8">
        <TabsContent value="dashboard">
          <div className="text-sm text-gray-600 dark:text-gray-300">Dashboard coming soon.</div>
        </TabsContent>
        <TabsContent value="samples">
          <div className="text-sm text-gray-600 dark:text-gray-300">Samples table coming soon.</div>
        </TabsContent>
      </div>
    </Tabs>
  )
}

export const Route = createFileRoute('/pathogen/$pathogenSlug')({
  component: PathogenPage,
})
