import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { PathogenPanel } from '@/components/custom/project/PathogenPanel'
import { PathogenMapSidebar } from '@/components/pathogenDashboard/PathogenMapSidebar'
import type { MapDisplayOption } from '@/components/pathogenDashboard/MapDisplayOptions'
import type { LocationState } from '@/components/pathogenDashboard/LocationFilter'
import { pathogenService } from '@/services/pathogenService'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'

export interface PathogenScreenProps {
  pathogenSlug: string
}

const MOCK_TODAY = new Date('2025-08-15T12:00:00Z')
type Timeframe = 'monthly' | '12m'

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
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as { tab?: string }
  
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

  const activeTab = search.tab === 'samples' ? 'samples' : 'map'

  const handleTabChange = (value: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set('tab', value)
    window.history.replaceState({}, '', url.toString())
  }

  // Map tab state
  const [timeframe, setTimeframe] = React.useState<Timeframe>('12m')
  const [displayMonth, setDisplayMonth] = React.useState<Date>(() => new Date(MOCK_TODAY))
  const [mapDisplayOption, setMapDisplayOption] = React.useState<MapDisplayOption>('all')
  const [currentLocation, setCurrentLocation] = React.useState<LocationState>({ level: 'africa' })

  // Date control handlers
  const handleTimeframeChange = (value: string) => {
    const newTimeframe = value as Timeframe
    setTimeframe(newTimeframe)
    if (newTimeframe === '12m') {
      setDisplayMonth(new Date(MOCK_TODAY))
    }
  }

  const handlePrevMonth = () => {
    setDisplayMonth((current) => {
      const newDate = new Date(current)
      newDate.setMonth(newDate.getMonth() - 1)
      return newDate
    })
  }

  const handleNextMonth = () => {
    setDisplayMonth((current) => {
      const newDate = new Date(current)
      newDate.setMonth(newDate.getMonth() + 1)
      return newDate
    })
  }

  const handleGoToToday = () => {
    setDisplayMonth(new Date(MOCK_TODAY))
  }

  const isCurrentMonthSelected =
    displayMonth.getFullYear() === MOCK_TODAY.getFullYear() &&
    displayMonth.getMonth() === MOCK_TODAY.getMonth()

  const isNextMonthDisabled = isCurrentMonthSelected

  const displayDateString =
    timeframe === 'monthly'
      ? isCurrentMonthSelected
        ? MOCK_TODAY.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : displayMonth.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
      : MOCK_TODAY.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  const areDateNavButtonsDisabled = timeframe !== 'monthly'

  const handleDownload = () => {
    console.log('Download report')
    // TODO: Implement download logic
  }

  // TODO: Replace with real data from getDashboardData()
  const mockPathogenStats = {
    isolateCount: 98635,
    isolateLabel: 'New isolates in last 12 months',
    graphData: [7200, 7850, 8100, 7900, 8200, 8500, 8900, 8300, 8000, 8700, 9100, 8500, 7900],
    graphStartDate: '2024-08-01T00:00:00Z',
    graphEndDate: '2025-08-15T00:00:00Z',
  }

  // TODO: Replace with real location data based on currentLocation.level
  const mockRegionData = [
    { name: 'East Africa', count: 31237 },
    { name: 'West Africa', count: 29282 },
    { name: 'Southern Africa', count: 25792 },
    { name: 'Central Africa', count: 10163 },
    { name: 'North Africa', count: 6168 },
  ]

  // Mock country data by region
  const mockCountryDataByRegion: Record<string, { name: string; count: number }[]> = {
    'East Africa': [
      { name: 'Kenya', count: 8500 },
      { name: 'Tanzania', count: 7200 },
      { name: 'Uganda', count: 6800 },
      { name: 'Ethiopia', count: 5900 },
      { name: 'Rwanda', count: 2800 },
    ],
    'West Africa': [
      { name: 'Nigeria', count: 12000 },
      { name: 'Ghana', count: 8500 },
      { name: 'Senegal', count: 4200 },
      { name: 'Mali', count: 3100 },
      { name: 'Burkina Faso', count: 1500 },
    ],
    'Southern Africa': [
      { name: 'South Africa', count: 15403 },
      { name: 'Zimbabwe', count: 5200 },
      { name: 'Botswana', count: 3100 },
      { name: 'Namibia', count: 2100 },
    ],
    'Central Africa': [
      { name: 'Democratic Republic of the Congo', count: 4800 },
      { name: 'Cameroon', count: 3200 },
      { name: 'Central African Republic', count: 1500 },
      { name: 'Gabon', count: 700 },
    ],
    'North Africa': [
      { name: 'Egypt', count: 2800 },
      { name: 'Morocco', count: 1900 },
      { name: 'Algeria', count: 1200 },
      { name: 'Tunisia', count: 270 },
    ],
  }

  const mockProvinceData = [
    { name: 'Gauteng', count: 5200 },
    { name: 'Western Cape', count: 4800 },
    { name: 'KwaZulu-Natal', count: 3400 },
  ]

  // Get appropriate data based on location level
  const getLocationData = () => {
    if (currentLocation.level === 'africa') {
      return { regionData: mockRegionData }
    }
    if (currentLocation.level === 'region' && currentLocation.region) {
      return { countryData: mockCountryDataByRegion[currentLocation.region] || [] }
    }
    if (currentLocation.level === 'country') {
      return { provinceData: mockProvinceData }
    }
    return {}
  }

  const locationData = getLocationData()

  return (
    <Tabs defaultValue="map" value={activeTab} onValueChange={handleTabChange}>
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
              {title(pathogenSlug)}
            </h1>
          </div>
          <TabsList>
            <TabsTrigger value="map">Map</TabsTrigger>
            <TabsTrigger value="samples">Isolates Table</TabsTrigger>
          </TabsList>
        </div>
      </div>
      <div className="container mx-auto p-4 sm:px-2 lg:p-8">
        <TabsContent value="map">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <PathogenMapSidebar
                displayDateString={displayDateString}
                timeframe={timeframe}
                onTimeframeChange={handleTimeframeChange}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onGoToToday={handleGoToToday}
                areDateNavButtonsDisabled={areDateNavButtonsDisabled}
                isNextMonthDisabled={isNextMonthDisabled}
                pathogenName={title(pathogenSlug)}
                isolateCount={mockPathogenStats.isolateCount}
                isolateLabel={mockPathogenStats.isolateLabel}
                graphData={mockPathogenStats.graphData}
                graphStartDate={mockPathogenStats.graphStartDate}
                graphEndDate={mockPathogenStats.graphEndDate}
                mapDisplayOption={mapDisplayOption}
                onMapDisplayChange={setMapDisplayOption}
                currentLocation={currentLocation}
                onLocationChange={setCurrentLocation}
                regionData={locationData.regionData}
                countryData={locationData.countryData}
                provinceData={locationData.provinceData}
                onDownload={handleDownload}
                isLoadingStats={false}
                isLoadingLocation={false}
              />
            </div>

            {/* Map Content Area */}
            <div className="lg:col-span-2">
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 p-8 min-h-[600px] flex items-center justify-center">
                <div className="text-center">
                  <p className="text-lg text-gray-600 dark:text-gray-300">Map section for you Tim :)</p>
                </div>
              </div>
            </div>
          </div>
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
