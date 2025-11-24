import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { PathogenPanel } from '@/components/custom/project/PathogenPanel'
import { PathogenMapSidebar } from '@/components/pathogenDashboard/PathogenMapSidebar'
import type { MapDisplayOption } from '@/components/pathogenDashboard/MapDisplayOptions'
import type { LocationState } from '@/components/pathogenDashboard/LocationFilter'
import africaTree from '@/constants/provinces'
import {
  createEmptyRegionTree,
  useDashboardData,
  type PathogenMonthlyRegionTree,
  type RegionLineageCounts,
} from '@/hooks/useDashboardData'
import { pathogenService } from '@/services/pathogenService'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'
import { LibreMap } from '@/components/custom/LibreMap'

export interface PathogenScreenProps {
  pathogenSlug: string
}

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
  const today = React.useMemo(() => new Date(), [])
  const dashboardData = useDashboardData()
  const { getRegionAggData } = dashboardData
  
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
  const [displayMonth, setDisplayMonth] = React.useState<Date | null>(null)
  const [mapDisplayOption, setMapDisplayOption] = React.useState<MapDisplayOption>('all')
  const [currentLocation, setCurrentLocation] = React.useState<LocationState>({ level: 'africa' })

  const regionAggData = React.useMemo(() => getRegionAggData({ now: today }), [getRegionAggData, today])
  console.log(regionAggData)

  const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`
  const monthKeyFromDate = (date: Date) =>
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`

  const monthlyMonths = React.useMemo(
    () => regionAggData.months.filter((m) => m.month !== 0),
    [regionAggData.months]
  )
  const totalIndex = React.useMemo(
    () => regionAggData.months.findIndex((m) => m.month === 0),
    [regionAggData.months]
  )
  const monthIndexMap = React.useMemo(() => {
    const map = new Map<string, number>()
    monthlyMonths.forEach((m, idx) => map.set(monthKey(m.year, m.month), idx))
    return map
  }, [monthlyMonths])

  const latestMonthDate = React.useMemo(() => {
    const latest = monthlyMonths[monthlyMonths.length - 1]
    if (!latest) return today
    return new Date(Date.UTC(latest.year, latest.month - 1, 1))
  }, [monthlyMonths, today])

  React.useEffect(() => {
    if (!monthlyMonths.length) return
    setDisplayMonth((current) => {
      const currentKey = current ? monthKeyFromDate(current) : null
      if (currentKey && monthIndexMap.has(currentKey)) return current
      const mostRecent = monthlyMonths[monthlyMonths.length - 1]
      return new Date(Date.UTC(mostRecent.year, mostRecent.month - 1, 1))
    })
  }, [monthIndexMap, monthlyMonths])

  // Date control handlers
  const handleTimeframeChange = (value: string) => {
    const newTimeframe = value as Timeframe
    setTimeframe(newTimeframe)
    if (newTimeframe === '12m') {
      setDisplayMonth(latestMonthDate)
    }
  }

  const changeMonth = (offset: number) => {
    setDisplayMonth((current) => {
      if (!current) return current
      const key = monthKeyFromDate(current)
      const index = monthIndexMap.get(key)
      if (index === undefined) return current
      const target = monthlyMonths[index + offset]
      if (!target) return current
      return new Date(Date.UTC(target.year, target.month - 1, 1))
    })
  }

  const handlePrevMonth = () => {
    changeMonth(-1)
  }

  const handleNextMonth = () => {
    changeMonth(1)
  }

  const handleGoToToday = () => {
    setDisplayMonth(latestMonthDate)
  }

  const isCurrentMonthSelected =
    !!displayMonth &&
    displayMonth.getUTCFullYear() === latestMonthDate.getUTCFullYear() &&
    displayMonth.getUTCMonth() === latestMonthDate.getUTCMonth()

  const isNextMonthDisabled = isCurrentMonthSelected || !monthlyMonths.length

  const displayDateString =
    timeframe === 'monthly'
      ? isCurrentMonthSelected
        ? today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : (displayMonth ?? latestMonthDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
      : today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  const areDateNavButtonsDisabled = timeframe !== 'monthly' || !monthlyMonths.length

  const handleDownload = () => {
    console.log('Download report')
    // TODO: Implement download logic
  }

  const pathogenRegionBuckets: PathogenMonthlyRegionTree[] = React.useMemo(() => {
    if (pathogenId && regionAggData.byPathogen[pathogenId]) {
      return regionAggData.byPathogen[pathogenId]
    }
    if (!regionAggData.months.length) return []
    return regionAggData.months.map(({ year, month }) => ({
      year,
      month,
      tree: createEmptyRegionTree(),
    }))
  }, [pathogenId, regionAggData.byPathogen, regionAggData.months])

  const bucketByKey = React.useMemo(() => {
    const map = new Map<string, PathogenMonthlyRegionTree>()
    pathogenRegionBuckets.forEach((bucket) => {
      map.set(monthKey(bucket.year, bucket.month), bucket)
    })
    return map
  }, [pathogenRegionBuckets])

  const selectedMonthKey = displayMonth ? monthKeyFromDate(displayMonth) : null
  const selectedMonthIndex =
    timeframe === 'monthly'
      ? selectedMonthKey && monthIndexMap.has(selectedMonthKey)
        ? monthIndexMap.get(selectedMonthKey) ?? monthlyMonths.length - 1
        : monthlyMonths.length - 1
      : totalIndex >= 0
      ? totalIndex
      : pathogenRegionBuckets.length - 1

  const activeBucket =
    selectedMonthIndex !== undefined && selectedMonthIndex >= 0
      ? pathogenRegionBuckets[selectedMonthIndex] ?? null
      : null

  const activeCounts = activeBucket?.tree?.counts?.total ?? 0

  const graphData = monthlyMonths.map((m) => {
    const bucket = bucketByKey.get(monthKey(m.year, m.month))
    return bucket?.tree?.counts?.total ?? 0
  })

  const graphStartDate = monthlyMonths.length
    ? new Date(Date.UTC(monthlyMonths[0].year, monthlyMonths[0].month - 1, 1)).toISOString()
    : today.toISOString()
  const graphEndDate = monthlyMonths.length
    ? new Date(
        Date.UTC(monthlyMonths[monthlyMonths.length - 1].year, monthlyMonths[monthlyMonths.length - 1].month - 1, 1)
      ).toISOString()
    : today.toISOString()

  const isolateLabel =
    timeframe === 'monthly'
      ? `New isolates in ${(displayMonth ?? latestMonthDate).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
        })}`
      : 'New isolates in last 12 months'

  const countLookup = React.useMemo(() => {
    const map = new Map<string, RegionLineageCounts>()
    const walk = (node: PathogenMonthlyRegionTree['tree'] | undefined, path: string[]) => {
      if (!node) return
      const nextPath = [...path, node.name]
      map.set(nextPath.join('|'), node.counts)
      node.children?.forEach((child) => walk(child, nextPath))
    }
    walk(activeBucket?.tree, [])
    return map
  }, [activeBucket?.tree])

  type BBox = [number, number, number, number]

  type ProvinceNode = {
    name: string
    type: 'continent' | 'subregion' | 'country' | 'province'
    bbox: BBox | null
    children?: ProvinceNode[]
  }

  const provinceTree = africaTree as ProvinceNode
  const emptyCounts = React.useMemo<RegionLineageCounts>(() => ({ total: 0, byLineage: {} }), [])
  const getCountsForPath = React.useCallback(
    (path: string[]) => countLookup.get(path.join('|')) ?? emptyCounts,
    [countLookup, emptyCounts]
  )

  const findChild = (node: ProvinceNode | undefined, name: string, type?: ProvinceNode['type']) =>
    node?.children?.find((child) => child.name === name && (!type || child.type === type))

  const regionData =
    provinceTree.children
      ?.filter((child) => child.type === 'subregion')
      .map((region) => ({
        name: region.name,
        count: getCountsForPath([provinceTree.name, region.name]).total,
      })) ?? []

  const countryData =
    currentLocation.level === 'region' && currentLocation.region
      ? (() => {
          const regionNode = findChild(provinceTree, currentLocation.region, 'subregion')
          const countries = regionNode?.children?.filter((child) => child.type === 'country') ?? []
          return countries.map((country) => ({
            name: country.name,
            count: getCountsForPath([provinceTree.name, regionNode?.name ?? '', country.name]).total,
          }))
        })()
      : []

  const provinceData =
    currentLocation.level === 'country' && currentLocation.region && currentLocation.country
      ? (() => {
          const regionNode = findChild(provinceTree, currentLocation.region, 'subregion')
          const countryNode = findChild(regionNode, currentLocation.country, 'country')
          const provinces = countryNode?.children?.filter((child) => child.type === 'province') ?? []
          return provinces.map((province) => ({
            name: province.name,
            count: getCountsForPath([
              provinceTree.name,
              regionNode?.name ?? '',
              countryNode?.name ?? '',
              province.name,
            ]).total,
          }))
        })()
      : []

  // Debug logging removed now that aggregation wiring is verified and data issues are known.

  const mergeBboxes = React.useCallback((current: BBox | null, next: BBox | null): BBox | null => {
    if (!next) return current
    if (!current) return [...next] as BBox
    return [
      Math.min(current[0], next[0]),
      Math.min(current[1], next[1]),
      Math.max(current[2], next[2]),
      Math.max(current[3], next[3]),
    ]
  }, [])

  const computeNodeBbox = React.useCallback(
    (node?: ProvinceNode | null): BBox | null => {
      if (!node) return null
      if (node.bbox) return node.bbox
    return node.children?.reduce<BBox | null>((acc, child) => mergeBboxes(acc, computeNodeBbox(child)), null) ?? null
  },
    [mergeBboxes]
  )

  // Pad a bounding box to zoom out and include nearby context.
  const expandBBox = React.useCallback(
    (bbox: BBox | null, factor: number): BBox | null => {
      if (!bbox) return null
      const [minLng, minLat, maxLng, maxLat] = bbox
      const width = maxLng - minLng
      const height = maxLat - minLat
      const lngPad = ((factor - 1) * width) / 2
      const latPad = ((factor - 1) * height) / 2
      return [minLng - lngPad, minLat - latPad, maxLng + lngPad, maxLat + latPad]
    },
    []
  )

  const getBoundsForLocation = React.useCallback(
    (location: LocationState): BBox | null => {
      if (location.level === 'africa') {
        return computeNodeBbox(provinceTree)
      }

      if (location.level === 'region' && location.region) {
        const regionNode = findChild(provinceTree, location.region, 'subregion')
        return computeNodeBbox(regionNode) ?? computeNodeBbox(provinceTree)
      }

      if (location.level === 'country' && location.region && location.country) {
        const regionNode = findChild(provinceTree, location.region, 'subregion')
        const countryNode = findChild(regionNode, location.country, 'country')
        return computeNodeBbox(countryNode) ?? computeNodeBbox(regionNode) ?? computeNodeBbox(provinceTree)
      }

      if (location.level === 'province' && location.region && location.country && location.province) {
        const regionNode = findChild(provinceTree, location.region, 'subregion')
        const countryNode = findChild(regionNode, location.country, 'country')
        const provinceNode = findChild(countryNode, location.province, 'province')
        return (
          expandBBox(computeNodeBbox(provinceNode), 1.25) ??
          expandBBox(computeNodeBbox(countryNode), 1.25) ??
          expandBBox(computeNodeBbox(regionNode), 1.4) ??
          computeNodeBbox(provinceTree)
        )
      }

      return computeNodeBbox(provinceTree)
    },
    [computeNodeBbox, expandBBox, provinceTree]
  )

  const currentBounds = React.useMemo(() => getBoundsForLocation(currentLocation), [currentLocation, getBoundsForLocation])

  return (
    <Tabs defaultValue="map" value={activeTab} onValueChange={handleTabChange}>
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800 lg:sticky lg:top-[64px] lg:z-40">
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
                isolateCount={activeCounts}
                isolateLabel={isolateLabel}
                graphData={graphData}
                graphStartDate={graphStartDate}
                graphEndDate={graphEndDate}
                mapDisplayOption={mapDisplayOption}
                onMapDisplayChange={setMapDisplayOption}
                currentLocation={currentLocation}
                onLocationChange={setCurrentLocation}
                regionData={regionData}
                countryData={countryData}
                provinceData={provinceData}
                onDownload={handleDownload}
                isLoadingStats={dashboardData.isLoading}
                isLoadingLocation={dashboardData.isFetching}
              />
            </div>

            {/* Map Content Area */}
            <div className="lg:col-span-2 lg:sticky lg:top-[204px] lg:h-[calc(100vh-228px)]">
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 min-h-[600px] lg:min-h-[calc(100vh-228px)] lg:h-full overflow-hidden">
                <LibreMap bounds={currentBounds ?? undefined} style={{ width: '100%', height: '100%' }} />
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
