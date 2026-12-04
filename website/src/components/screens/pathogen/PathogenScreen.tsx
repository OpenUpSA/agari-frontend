import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { PathogenPanel } from '@/components/custom/project/PathogenPanel'
import { PathogenMapSidebar, type LegendValue } from '@/components/pathogenDashboard/PathogenMapSidebar'
import type { MapDisplayOption } from '@/components/pathogenDashboard/MapDisplayOptions'
import type { LocationState } from '@/components/pathogenDashboard/LocationFilter'
import africaTree from '@/constants/provinces'
import {
  DEFAULT_MAP_FILTER_OPTION,
  MAP_FILTER_FIELDS,
  PATHOGEN_MAP_FILTERS,
  type MapFilterField,
  type MapFilterFieldId,
} from '@/constants/mapFilters'
import {
  createEmptyRegionTree,
  useDashboardData,
  type PathogenMonthlyRegionTree,
  type RegionFacetCounts,
} from '@/hooks/useDashboardData'
import { normalizeCountryKey } from '@/constants/locationAliases'
import { pathogenService } from '@/services/pathogenService'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'
import { LibreMap } from '@/components/custom/LibreMap'
import { MarkerSvgOverlay } from '@/components/custom/map-markers/MarkerSvgOverlay'
import { RegionValuePopup } from '@/components/custom/map-markers/RegionValuePopup'
import type { RegionCentroid, RegionFacetValue } from '@/components/custom/map-markers/types'
import { getFacetColor } from '@/components/custom/map-markers/colors'
import { FullscreenControl, NavigationControl, Popup, ScaleControl } from 'react-map-gl/maplibre'
import { downloadPathogenMapReport } from '@/utils/pathogenMapReport'
import { toast } from 'sonner'

export interface PathogenScreenProps {
  pathogenSlug: string
}

const debugLog = (...args: unknown[]) => {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log(...args)
  }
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
    ecoli: 'Escherichia coli',
    'escherichia-coli': 'Escherichia coli',
    mpox: 'Mpox',
  }
  return m[slug] || slug
}

const SLUG_TO_PATHOGEN_TYPE: Record<string, PathogenType> = {
  'cholera': 'cholera',
  'ecoli': 'ecoli',
  'escherichia-coli': 'ecoli',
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
  const [selectedYear, setSelectedYear] = React.useState<number>(today.getFullYear())
  const [mapDisplayOption, setMapDisplayOption] = React.useState<MapDisplayOption>(DEFAULT_MAP_FILTER_OPTION)
  const [selectedValueIds, setSelectedValueIds] = React.useState<Set<string>>(new Set())
  const [currentLocation, setCurrentLocation] = React.useState<LocationState>({ level: 'africa' })
  const [hoveredFeature, setHoveredFeature] = React.useState<RegionCentroid | null>(null)

  const mapFilterOptions = React.useMemo<MapFilterField[]>(() => {
    const ids = pathogenType ? PATHOGEN_MAP_FILTERS[pathogenType] : null
    const optionIds = ids && ids.length ? ids : [DEFAULT_MAP_FILTER_OPTION]
    return optionIds.map((id) => MAP_FILTER_FIELDS[id] ?? MAP_FILTER_FIELDS[DEFAULT_MAP_FILTER_OPTION])
  }, [pathogenType])

  const activeField = React.useMemo(
    () => MAP_FILTER_FIELDS[mapDisplayOption] ?? MAP_FILTER_FIELDS[DEFAULT_MAP_FILTER_OPTION],
    [mapDisplayOption]
  )

  React.useEffect(() => {
    if (!mapFilterOptions.find((option) => option.id === mapDisplayOption)) {
      setMapDisplayOption(mapFilterOptions[0]?.id ?? DEFAULT_MAP_FILTER_OPTION)
      setSelectedValueIds(new Set())
    }
  }, [mapDisplayOption, mapFilterOptions])

  React.useEffect(() => {
    setSelectedValueIds(new Set())
  }, [mapDisplayOption])
  const handleFeatureClick = React.useCallback((feature: RegionCentroid) => {
    setHoveredFeature(feature)
    if (feature.clusterSize && feature.clusterSize > 1) {
      if (feature.regionName) setCurrentLocation({ level: 'region', region: feature.regionName })
      else setCurrentLocation({ level: 'africa' })
      return
    }
    if (feature.level === 'country') {
      if (feature.regionName) setCurrentLocation({ level: 'country', region: feature.regionName, country: feature.countryName ?? feature.name })
      return
    }
    if (feature.level === 'province' && feature.regionName && feature.countryName) {
      setCurrentLocation({
        level: 'country',
        region: feature.regionName,
        country: feature.countryName,
        province: feature.provinceName ?? feature.name,
      })
    }
  }, [])

  const regionAggData = React.useMemo(
    () =>
      getRegionAggData({
        type: 'year',
        year: selectedYear,
        facetId: (activeField.sourceKey as MapFilterFieldId) ?? 'lineage',
      }),
    [activeField.sourceKey, getRegionAggData, selectedYear]
  )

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

  // Ensure displayMonth is valid for the current year view
  React.useEffect(() => {
    if (!monthlyMonths.length) return

    // If we have a displayMonth, check if it's in the current year
    if (displayMonth) {
      const displayYear = displayMonth.getUTCFullYear()
      if (displayYear !== selectedYear) {
        // If we switched years, try to keep the same month, or default to latest available
        const newMonth = new Date(Date.UTC(selectedYear, displayMonth.getUTCMonth(), 1))
        // Check if this month exists in our data (it should since we generate all months for the year)
        setDisplayMonth(newMonth)
      }
    } else {
      // Initial load or reset
      const mostRecent = monthlyMonths[monthlyMonths.length - 1]
      setDisplayMonth(new Date(Date.UTC(mostRecent.year, mostRecent.month - 1, 1)))
    }
  }, [selectedYear, monthlyMonths])

  // Date control handlers
  const handleTimeframeChange = (value: string) => {
    const newTimeframe = value as Timeframe
    setTimeframe(newTimeframe)
  }

  const handlePrevYear = () => {
    setSelectedYear((prev) => Math.max(prev - 1, dashboardData.minYear))
  }

  const handleNextYear = () => {
    setSelectedYear((prev) => Math.min(prev + 1, dashboardData.maxYear))
  }

  const handlePrevMonth = () => {
    setDisplayMonth((current) => {
      if (!current) return current
      const currentMonth = current.getUTCMonth()
      if (currentMonth === 0) {
        // Go to previous year Dec
        const prevYear = selectedYear - 1
        if (prevYear >= dashboardData.minYear) {
          setSelectedYear(prevYear)
          return new Date(Date.UTC(prevYear, 11, 1))
        }
        return current
      }
      return new Date(Date.UTC(selectedYear, currentMonth - 1, 1))
    })
  }

  const handleNextMonth = () => {
    setDisplayMonth((current) => {
      if (!current) return current
      const currentMonth = current.getUTCMonth()
      if (currentMonth === 11) {
        // Go to next year Jan
        const nextYear = selectedYear + 1
        if (nextYear <= dashboardData.maxYear) {
          setSelectedYear(nextYear)
          return new Date(Date.UTC(nextYear, 0, 1))
        }
        return current
      }
      return new Date(Date.UTC(selectedYear, currentMonth + 1, 1))
    })
  }

  // displayMonth holds a calendar month as midnight UTC on its 1st. "Today"
  // is the user's own calendar month, read in local time and stored the same
  // way, so the two compare and render consistently in any timezone (UAT
  // DASH-01).
  const handleGoToToday = () => {
    const now = new Date()
    setSelectedYear(now.getFullYear())
    setDisplayMonth(new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)))
  }

  const handleStackedAreaMonthClick = React.useCallback(
    (date: Date) => {
      const year = date.getUTCFullYear()
      const clampedYear = Math.min(Math.max(year, dashboardData.minYear), dashboardData.maxYear)
      setSelectedYear(clampedYear)
      setDisplayMonth(new Date(Date.UTC(clampedYear, date.getUTCMonth(), 1)))
      setTimeframe('monthly')
    },
    [dashboardData.maxYear, dashboardData.minYear]
  )

  const isCurrentMonthSelected =
    !!displayMonth &&
    displayMonth.getUTCFullYear() === today.getFullYear() &&
    displayMonth.getUTCMonth() === today.getMonth()

  const isNextYearDisabled = selectedYear >= dashboardData.maxYear
  const isPrevYearDisabled = selectedYear <= dashboardData.minYear

  const isNextMonthDisabled = displayMonth?.getUTCMonth() === 11 && isNextYearDisabled
  const isPrevMonthDisabled = displayMonth?.getUTCMonth() === 0 && isPrevYearDisabled

  const displayDateString =
    timeframe === 'monthly'
      ? displayMonth
        ? (displayMonth).toLocaleDateString('en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' })
        : (latestMonthDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' })
      : `Jan ${selectedYear} - Dec ${selectedYear}`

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

  const locationForData = React.useMemo<LocationState>(() => {
    if (currentLocation.level === 'province') {
      return { level: 'country', region: currentLocation.region, country: currentLocation.country }
    }
    return currentLocation
  }, [currentLocation])

  const getCountsNodeForLocation = React.useCallback(
    (tree?: PathogenMonthlyRegionTree['tree'] | null, location?: LocationState | null) => {
      if (!tree || !location) return null
      if (location.level === 'region' && location.region) {
        return tree.children?.find((child) => child.name === location.region) ?? null
      }
      if (location.level === 'country' && location.region && location.country) {
        const regionNode = tree.children?.find((child) => child.name === location.region)
        return regionNode?.children?.find((child) => child.name === location.country) ?? null
      }
      return tree
    },
    []
  )

  const summarizeCounts = React.useCallback(
    (counts?: RegionFacetCounts | null, selectionOverride?: Set<string>) => {
      if (!counts || !counts.byValue) return { total: 0, values: [] as RegionFacetValue[] }
      const selection = selectionOverride ?? selectedValueIds
      const values = Object.entries(counts.byValue)
        .filter(([, count]) => count > 0)
        .map(([id, count]) => ({ id, label: id, count, kind: 'value' as const }))
        .sort((a, b) => b.count - a.count)
      const filteredValues = selection.size === 0 ? values : values.filter((v) => selection.has(v.id))
      const total = filteredValues.reduce((sum, v) => sum + v.count, 0)
      return { total, values: filteredValues }
    },
    [selectedValueIds]
  )

  const mergeCountsMutable = React.useCallback((target: RegionFacetCounts, source?: RegionFacetCounts | null) => {
    if (!source) return
    target.total += source.total
    Object.entries(source.byValue).forEach(([id, value]) => {
      target.byValue[id] = (target.byValue[id] ?? 0) + value
    })
  }, [])

  const mergeCounts = React.useCallback((a?: RegionFacetCounts | null, b?: RegionFacetCounts | null): RegionFacetCounts => {
    const result: RegionFacetCounts = { total: 0, byValue: {} }
    const apply = (src?: RegionFacetCounts | null) => {
      if (!src) return
      result.total += src.total
      Object.entries(src.byValue).forEach(([id, value]) => {
        result.byValue[id] = (result.byValue[id] ?? 0) + value
      })
    }
    apply(a)
    apply(b)
    return result
  }, [])

  const aggregateCounts = React.useCallback(
    (list: Array<RegionFacetCounts | null | undefined>) =>
      list.reduce<RegionFacetCounts>(
        (acc, counts) => mergeCounts(acc, counts),
        { total: 0, byValue: {} }
      ),
    [mergeCounts]
  )

  const computeUnknownProvinceCounts = React.useCallback(
    (countryCounts?: RegionFacetCounts | null, provinceCounts: Array<RegionFacetCounts | null | undefined> = []) => {
      if (!countryCounts) return null
      const provinceTotals = aggregateCounts(provinceCounts)
      const byValue: Record<string, number> = {}
      let total = 0

      const keys = new Set([...Object.keys(countryCounts.byValue), ...Object.keys(provinceTotals.byValue)])
      keys.forEach((key) => {
        const remaining = (countryCounts.byValue[key] ?? 0) - (provinceTotals.byValue[key] ?? 0)
        if (remaining > 0) {
          byValue[key] = remaining
          total += remaining
        }
      })

      const totalRemaining = countryCounts.total - provinceTotals.total
      if (total <= 0 && totalRemaining > 0) {
        // Fallback in case per-value subtraction missed counts (e.g. value not present in byValue)
        total = totalRemaining
      }

      if (total <= 0) return null
      return { total, byValue }
    },
    [aggregateCounts]
  )

  const isolateLabel =
    timeframe === 'monthly'
      ? `New isolates in ${(displayMonth ?? latestMonthDate).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
        })}`
      : `New isolates in ${selectedYear}`

  const countLookup = React.useMemo(() => {
    const map = new Map<string, RegionFacetCounts>()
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
    centroid: [number, number] | null
    children?: ProvinceNode[]
  }

  const provinceTree = africaTree as unknown as ProvinceNode
  const emptyCounts = React.useMemo<RegionFacetCounts>(() => ({ total: 0, byValue: {} }), [])
  const regionByCountry = React.useMemo(() => {
    const map = new Map<string, string>()
    provinceTree.children?.forEach((region) => {
      if (region.type !== 'subregion') return
      region.children?.forEach((country) => {
        if (country.type === 'country') {
          map.set(country.name, region.name)
        }
      })
    })
    return map
  }, [provinceTree])

  const regionByNormalized = React.useMemo(() => {
    const map = new Map<string, string>()
    provinceTree.children?.forEach((region) => {
      if (region.type !== 'subregion') return
      region.children?.forEach((country) => {
        if (country.type === 'country') {
          map.set(normalizeCountryKey(country.name), region.name)
        }
      })
    })
    return map
  }, [provinceTree])

  const countryByNormalized = React.useMemo(() => {
    const map = new Map<string, string>()
    provinceTree.children?.forEach((region) => {
      if (region.type !== 'subregion') return
      region.children?.forEach((country) => {
        if (country.type === 'country') {
          map.set(normalizeCountryKey(country.name), country.name)
        }
      })
    })
    return map
  }, [provinceTree])

  const aggregateUnmatched = React.useCallback(
    (bucket: PathogenMonthlyRegionTree | null | undefined) => {
      const byCountry = new Map<string, RegionFacetCounts>() // always used for Unknown rows/markers
      const extraByRegion = new Map<string, RegionFacetCounts>() // only for countries not present in tree
      const extraContinent: RegionFacetCounts = { total: 0, byValue: {} }
      const seenCountries = new Set<string>()

      if (!bucket) return { byCountry, extraByRegion, extraContinent }

      const addExtrasToMaps = (countryName: string, counts?: RegionFacetCounts | null) => {
        if (!counts || counts.total <= 0) return
        const normalized = normalizeCountryKey(countryName)
        const canonicalCountry = countryByNormalized.get(normalized) ?? countryName
        const regionName = regionByCountry.get(canonicalCountry) || regionByNormalized.get(normalized)

        if (regionName) {
          const regionCounts = extraByRegion.get(regionName) ?? { total: 0, byValue: {} }
          extraByRegion.set(regionName, mergeCounts(regionCounts, counts))
        }
        mergeCountsMutable(extraContinent, counts)
      }

      bucket.tree.children?.forEach((subregion) => {
        subregion.children?.forEach((country) => {
          const provinceSummaries = country.children?.map((p) => p.counts) ?? []
          const normalized = normalizeCountryKey(country.name)
          const canonicalCountry = countryByNormalized.get(normalized) ?? country.name
          seenCountries.add(canonicalCountry)

          const explicitUnmatched = bucket.unmatchedProvinces?.[country.name]
          const unknownCounts = explicitUnmatched
            ? aggregateCounts(Object.values(explicitUnmatched))
            : computeUnknownProvinceCounts(country.counts, provinceSummaries)

          if (unknownCounts && unknownCounts.total > 0) {
            byCountry.set(canonicalCountry, unknownCounts)
          }
        })
      })

      if (bucket.unmatchedProvinces) {
        Object.entries(bucket.unmatchedProvinces).forEach(([countryName, provinces]) => {
          const normalized = normalizeCountryKey(countryName)
          const canonicalCountry = countryByNormalized.get(normalized) ?? countryName
          if (seenCountries.has(canonicalCountry)) return
          const aggregated = aggregateCounts(Object.values(provinces))
          if (aggregated.total > 0) {
            byCountry.set(canonicalCountry, aggregated)
            addExtrasToMaps(canonicalCountry, aggregated)
          }
        })
      }

      if (process.env.NODE_ENV !== 'production') {
        // debugLog('Unmatched summary', {
        //   bucket: bucket ? `${bucket.year}-${bucket.month}` : 'none',
        //   countriesWithUnknown: Array.from(byCountry.keys()),
        //   totalUnknownFromMissingCountries: extraContinent.total,
        // })
      }

      return { byCountry, extraByRegion, extraContinent }
    },
    [aggregateCounts, computeUnknownProvinceCounts, countryByNormalized, mergeCounts, mergeCountsMutable, regionByCountry, regionByNormalized]
  )

  const unmatchedActive = React.useMemo(() => aggregateUnmatched(activeBucket), [activeBucket, aggregateUnmatched])
  const getCountsWithUnmatched = React.useCallback(
    (bucket: PathogenMonthlyRegionTree | null | undefined, location: LocationState) => {
      const baseNode = getCountsNodeForLocation(bucket?.tree, location)
      const aggregates = aggregateUnmatched(bucket)

      if (location.level === 'country') {
        return baseNode?.counts ?? aggregates.byCountry.get(location.country) ?? emptyCounts
      }

      if (location.level === 'region' && location.region) {
        const extra = aggregates.extraByRegion.get(location.region)
        return mergeCounts(baseNode?.counts, extra)
      }

      if (location.level === 'africa') {
        return mergeCounts(baseNode?.counts, aggregates.extraContinent)
      }

      return baseNode?.counts ?? emptyCounts
    },
    [aggregateUnmatched, emptyCounts, getCountsNodeForLocation, mergeCounts]
  )
  const getCountsForPath = React.useCallback(
    (path: string[]) => countLookup.get(path.join('|')) ?? emptyCounts,
    [countLookup, emptyCounts]
  )

  const graphData = monthlyMonths.map((m) => {
    const bucket = bucketByKey.get(monthKey(m.year, m.month))
    const combined = getCountsWithUnmatched(bucket ?? null, locationForData)
    return summarizeCounts(combined).total
  })

  const graphStartDate = monthlyMonths.length
    ? new Date(Date.UTC(monthlyMonths[0].year, monthlyMonths[0].month - 1, 1)).toISOString()
    : today.toISOString()
  const graphEndDate = new Date(Date.UTC(selectedYear, 11, 31)).toISOString()
  const hasCurrentMonthData = monthlyMonths.length > 0


  const findChild = (node: ProvinceNode | undefined, name: string, type?: ProvinceNode['type']) =>
    node?.children?.find((child) => child.name === name && (!type || child.type === type))

  const regionData =
    provinceTree.children
      ?.filter((child) => child.type === 'subregion')
      .map((region) => ({
        name: region.name,
        count: summarizeCounts(
          mergeCounts(
            getCountsForPath([provinceTree.name, region.name]),
            unmatchedActive.extraByRegion.get(region.name)
          )
        ).total,
      })) ?? []

  const countryData = React.useMemo(() => {
    if (currentLocation.level === 'region' && currentLocation.region) {
      const regionNode = findChild(provinceTree, currentLocation.region, 'subregion')
      const countries = regionNode?.children?.filter((child) => child.type === 'country') ?? []
      return countries.map((country) => ({
        name: country.name,
        count: summarizeCounts(
          mergeCounts(
            getCountsForPath([provinceTree.name, regionNode?.name ?? '', country.name]),
            null // base tree country counts already include unmatched; extras handled separately
          )
        ).total,
      }))
    }
    return []
  }, [currentLocation, getCountsForPath, mergeCounts, provinceTree, summarizeCounts, unmatchedActive])

  const provinceData = React.useMemo(() => {
    if (currentLocation.level === 'country' && currentLocation.region && currentLocation.country) {
      const regionNode = findChild(provinceTree, currentLocation.region, 'subregion')
      const countryNode = findChild(regionNode, currentLocation.country, 'country')
      const provinces = countryNode?.children?.filter((child) => child.type === 'province') ?? []
      const rows = provinces.map((province) => ({
        name: province.name,
        count: summarizeCounts(
          getCountsForPath([
            provinceTree.name,
            regionNode?.name ?? '',
            countryNode?.name ?? '',
            province.name,
          ])
        ).total,
      }))

      const unmatchedCounts =
        unmatchedActive.byCountry.get(currentLocation.country) ||
        computeUnknownProvinceCounts(
          getCountsForPath([provinceTree.name, regionNode?.name ?? '', countryNode?.name ?? '']),
          provinces.map((p) =>
            getCountsForPath([provinceTree.name, regionNode?.name ?? '', countryNode?.name ?? '', p.name])
          )
        )
      const unknownCount = summarizeCounts(unmatchedCounts).total
      if (unknownCount > 0) {
        rows.push({ name: 'Unknown', count: unknownCount })
      }

      return rows
    }
    return []
  }, [computeUnknownProvinceCounts, currentLocation, getCountsForPath, provinceTree, summarizeCounts, unmatchedActive])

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
        const provinceNode = location.province ? findChild(countryNode, location.province, 'province') : null
        return (
          expandBBox(computeNodeBbox(provinceNode), 1.25) ??
          computeNodeBbox(countryNode) ??
          computeNodeBbox(regionNode) ??
          computeNodeBbox(provinceTree)
        )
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

  const activeCounts = React.useMemo(() => {
    const combined = getCountsWithUnmatched(activeBucket, locationForData)
    return summarizeCounts(combined).total
  }, [activeBucket, getCountsWithUnmatched, locationForData, summarizeCounts])

  const legendSummary = React.useMemo(
    () => {
      if (mapDisplayOption === 'all') return { total: 0, values: [] as RegionFacetValue[] }
      const combined = getCountsWithUnmatched(activeBucket, locationForData)
      return summarizeCounts(combined, new Set())
    },
    [activeBucket, getCountsWithUnmatched, locationForData, mapDisplayOption, summarizeCounts]
  )

  const legendValues = React.useMemo<LegendValue[]>(() => {
    if (mapDisplayOption === 'all') return []
    return legendSummary.values.map((value) => ({
      id: value.id,
      label: value.label,
      count: value.count,
      color: getFacetColor(value),
    }))
  }, [legendSummary, mapDisplayOption])

  const handleDownload = React.useCallback(() => {
    const monthlyBucketsForYear =
      timeframe === '12m'
        ? pathogenRegionBuckets.filter((bucket) => bucket.year === selectedYear && bucket.month !== 0)
        : []
    const bucketsForReport =
      timeframe === '12m' && monthlyBucketsForYear.length > 0
        ? monthlyBucketsForYear
        : activeBucket
        ? [activeBucket]
        : []
    const primaryBucket = bucketsForReport[0] ?? activeBucket
    if (!primaryBucket) {
      toast.error('No data available to download for this view.')
      return
    }
    const locationForReport =
      locationForData.level === 'country'
        ? { level: 'country', region: locationForData.region, country: locationForData.country }
        : locationForData
    try {
      const result = downloadPathogenMapReport({
        pathogenName: title(pathogenSlug),
        pathogenSlug,
        displayDateString,
        bucket: primaryBucket,
        buckets: bucketsForReport,
        activeField,
        mapDisplayOption,
        selectedValueIds,
        legendValues,
        locationForData: locationForReport,
        summarizeCounts,
      })
      if (!result) {
        toast.error('Unable to generate report.')
      }
    } catch (error) {
      console.error('Failed to download pathogen map report', error)
      toast.error('Failed to download report')
    }
  }, [
    activeBucket,
    activeField,
    displayDateString,
    legendValues,
    locationForData,
    mapDisplayOption,
    pathogenSlug,
    pathogenRegionBuckets,
    selectedValueIds,
    selectedYear,
    summarizeCounts,
    timeframe,
  ])

  React.useEffect(() => {
    if (mapDisplayOption === 'all') return
    const available = new Set(legendValues.map((v) => v.id))
    setSelectedValueIds((prev) => {
      if (prev.size === 0) return prev
      const filtered = new Set(Array.from(prev).filter((id) => available.has(id)))
      if (filtered.size === prev.size) return prev
      return filtered
    })
  }, [legendValues, mapDisplayOption])

  const stackedAreaCategories = React.useMemo(() => legendValues.map((value) => value.id), [legendValues])

  const stackedAreaColors = React.useMemo(() => {
    const colorMap: Record<string, string> = {}
    legendValues.forEach((value) => {
      colorMap[value.id] = value.color
    })
    return colorMap
  }, [legendValues])

  const stackedAreaData = React.useMemo(() => {
    if (mapDisplayOption === 'all' || stackedAreaCategories.length === 0) return []
    return monthlyMonths.map((m) => {
      const bucket = bucketByKey.get(monthKey(m.year, m.month))
      const counts = getCountsWithUnmatched(bucket ?? null, locationForData)
      const row: Record<string, number | string> = {
        date: new Date(Date.UTC(m.year, m.month - 1, 1)).toISOString(),
      }
      stackedAreaCategories.forEach((id) => {
        row[id] = counts?.byValue[id] ?? 0
      })
      return row
    })
  }, [
    bucketByKey,
    getCountsWithUnmatched,
    locationForData,
    mapDisplayOption,
    monthlyMonths,
    stackedAreaCategories,
  ])

  const stackedAreaStartDate = React.useMemo(
    () =>
      monthlyMonths.length
        ? new Date(Date.UTC(monthlyMonths[0].year, monthlyMonths[0].month - 1, 1))
        : null,
    [monthlyMonths]
  )

  const stackedAreaEndDate = React.useMemo(
    () =>
      monthlyMonths.length
        ? new Date(
            Date.UTC(
              monthlyMonths[monthlyMonths.length - 1].year,
              monthlyMonths[monthlyMonths.length - 1].month,
              0
            )
          )
        : null,
    [monthlyMonths]
  )

  const handleToggleLegendValue = React.useCallback(
    (valueId: string) => {
      const availableIds = legendValues.map((v) => v.id)
      setSelectedValueIds((prev) => {
        const working = prev.size === 0 ? new Set(availableIds) : new Set(prev)
        if (working.has(valueId)) {
          working.delete(valueId)
        } else {
          working.add(valueId)
        }
        if (working.size === 0 || working.size === availableIds.length) return new Set()
        return working
      })
    },
    [legendValues]
  )

  const handleSelectAllLegendValues = React.useCallback(() => setSelectedValueIds(new Set()), [])

  const regionFeatures = React.useMemo<RegionCentroid[]>(() => {
    if (!activeBucket) return []
    const features: RegionCentroid[] = []
    if (process.env.NODE_ENV !== 'production') {
      const unmatched = unmatchedActive.byCountry
      const locationKey =
        locationForData.level === 'country'
          ? locationForData.country
          : locationForData.level === 'region'
          ? locationForData.region
          : 'africa'
      // debugLog('Building features', {
      //   location: locationForData,
      //   unmatchedCountries: Array.from(unmatched.keys()),
      //   unmatchedForLocation: locationKey ? unmatched.get(locationKey) : undefined,
      // })
    }

    activeBucket.tree.children?.forEach(subregion => {
      const regionNode = findChild(provinceTree, subregion.name, 'subregion')
      subregion.children?.forEach(country => {
        const countryNode = findChild(regionNode, country.name, 'country')
        const provinceSummaries = country.children?.map((p) => p.counts) ?? []
        if (countryNode?.centroid) {
          const summary = summarizeCounts(country.counts)
          features.push({
            id: `country-${subregion.name}|${country.name}`,
            name: country.name,
            level: 'country',
            regionName: subregion.name,
            countryName: country.name,
            longitude: countryNode.centroid[0],
            latitude: countryNode.centroid[1],
            totalCount: summary.total,
            values: summary.values,
          })
        }

        country.children?.forEach(province => {
          const provinceNode = findChild(countryNode, province.name, 'province')
          if (!provinceNode?.centroid) return
          const summary = summarizeCounts(province.counts)
          features.push({
            id: `province-${subregion.name}|${country.name}|${province.name}`,
            name: province.name,
            level: 'province',
            regionName: subregion.name,
            countryName: country.name,
            provinceName: province.name,
            longitude: provinceNode.centroid[0],
            latitude: provinceNode.centroid[1],
            totalCount: summary.total,
            values: summary.values,
          })
        })

        const unmatchedAggregates =
          unmatchedActive.byCountry.get(country.name) ||
          computeUnknownProvinceCounts(country.counts, provinceSummaries)
        if (unmatchedAggregates && countryNode?.centroid) {
          const summary = summarizeCounts(unmatchedAggregates)
          features.push({
            id: `province-unmatched-${subregion.name}|${country.name}|unknown`,
            name: 'Unknown',
            level: 'province',
            regionName: subregion.name,
            countryName: country.name,
            provinceName: 'Unknown',
            longitude: countryNode.centroid![0],
            latitude: countryNode.centroid![1],
            totalCount: summary.total,
            values: summary.values,
          })
        }
      })
    })

      const matchesLocation = (feature: RegionCentroid) => {
        if (locationForData.level === 'region') {
          return feature.regionName === locationForData.region
        }
        if (locationForData.level === 'country') {
          return feature.countryName === locationForData.country
        }
        return true
      }

    return features.filter(matchesLocation)
  }, [activeBucket, findChild, locationForData, summarizeCounts, unmatchedActive])

  const holeProgress = mapDisplayOption === 'all' ? 0 : 1

  return (
    <Tabs defaultValue="map" value={activeTab} onValueChange={handleTabChange}>
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800 sm:sticky sm:top-16 sm:z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="pt-6 flex flex-col gap-4">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
              {title(pathogenSlug)}
            </h1>
            <TabsList>
              <TabsTrigger value="map">Map</TabsTrigger>
              <TabsTrigger value="samples">Isolates Table</TabsTrigger>
            </TabsList>
          </div>
        </div>
      </div>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <TabsContent value="map">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,1fr)_minmax(0,3fr)] gap-8 items-start">
            {/* Sidebar */}
            <div className="lg:min-w-[320px]">
              <PathogenMapSidebar
                displayDateString={displayDateString}
                timeframe={timeframe}
                onTimeframeChange={handleTimeframeChange}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onPrevYear={handlePrevYear}
                onNextYear={handleNextYear}
                onGoToToday={handleGoToToday}
                areDateNavButtonsDisabled={false}
                isNextMonthDisabled={isNextMonthDisabled}
                isPrevMonthDisabled={isPrevMonthDisabled}
                isNextYearDisabled={isNextYearDisabled}
                isPrevYearDisabled={isPrevYearDisabled}
                displayMonth={displayMonth}
                isCurrentTimeframe={hasCurrentMonthData}
                isCurrentMonthSelected={isCurrentMonthSelected}
                pathogenName={title(pathogenSlug)}
                isolateCount={activeCounts}
                isolateLabel={isolateLabel}
                graphData={graphData}
                graphStartDate={graphStartDate}
                graphEndDate={graphEndDate}
                mapDisplayOption={mapDisplayOption}
                onMapDisplayChange={setMapDisplayOption}
                mapDisplayOptions={mapFilterOptions}
                legendValues={legendValues}
                legendTitle={activeField.pluralTitle}
                selectedLegendValues={selectedValueIds}
                onToggleLegendValue={handleToggleLegendValue}
                onSelectAllLegendValues={handleSelectAllLegendValues}
                stackedAreaData={stackedAreaData}
                stackedAreaCategories={stackedAreaCategories}
                stackedAreaColors={stackedAreaColors}
                stackedAreaStartDate={stackedAreaStartDate}
                stackedAreaEndDate={stackedAreaEndDate}
                stackedAreaCurrentDate={displayMonth ?? latestMonthDate}
                onStackedAreaMonthClick={handleStackedAreaMonthClick}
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

            {/* <div className="lg:sticky lg:top-[204px] lg:h-[calc(100vh-228px)] min-w-0"> */}
            <div className="lg:sticky lg:top-[196px] lg:h-[calc(100vh-220px)] min-w-0">
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 min-h-[600px] lg:min-h-[calc(100vh-228px)] lg:h-full overflow-hidden">
                <LibreMap bounds={currentBounds ?? undefined} style={{ width: '100%', height: '100%' }} >
                  <MarkerSvgOverlay
                    features={regionFeatures}
                    holeProgress={holeProgress}
                    onHoverFeatureChange={setHoveredFeature}
                    onClickFeature={handleFeatureClick}
                  />
                  {hoveredFeature && hoveredFeature.values && hoveredFeature.values.some(l => l.count > 0) && (
                    <Popup
                      longitude={hoveredFeature.longitude}
                      latitude={hoveredFeature.latitude}
                      anchor="top"
                      closeOnMove={false}
                      closeButton={false}
                      offset={12}
                    >
                      <RegionValuePopup feature={hoveredFeature} />
                    </Popup>
                  )}
                  <NavigationControl/>
                  <FullscreenControl/>
                  {/* <ScaleControl/> */}
                </LibreMap>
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
