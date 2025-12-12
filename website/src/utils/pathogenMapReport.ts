import type { MapDisplayOption } from '@/components/pathogenDashboard/MapDisplayOptions'
import type { LegendValue } from '@/components/pathogenDashboard/PathogenMapSidebar'
import type { LocationState } from '@/components/pathogenDashboard/LocationFilter'
import type { MapFilterField } from '@/constants/mapFilters'
import type { PathogenMonthlyRegionTree, RegionFacetCounts } from '@/hooks/useDashboardData'

type SummarizeCounts = (
  counts?: RegionFacetCounts | null,
  selectionOverride?: Set<string>
) => { total: number; values: Array<{ id: string; label: string; count: number }> }

export interface PathogenMapReportOptions {
  pathogenName: string
  pathogenSlug: string
  displayDateString: string
  bucket: PathogenMonthlyRegionTree | null | undefined
  buckets?: PathogenMonthlyRegionTree[]
  activeField: MapFilterField
  mapDisplayOption: MapDisplayOption
  selectedValueIds: Set<string>
  legendValues: LegendValue[]
  locationForData: LocationState
  summarizeCounts: SummarizeCounts
  now?: Date
}

type CsvRow = Array<string | number>

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const escapeCsvValue = (value: string | number): string => {
  const str = value === undefined || value === null ? '' : String(value)
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

const formatMonth = (month: number) => {
  if (month === 0) return 'All'
  return MONTH_LABELS[month - 1] ?? String(month)
}

const mergeCounts = (target: RegionFacetCounts, source?: RegionFacetCounts | null) => {
  if (!source) return target
  target.total += source.total
  Object.entries(source.byValue).forEach(([id, value]) => {
    target.byValue[id] = (target.byValue[id] ?? 0) + value
  })
  return target
}

const matchesLocation = (
  regionName: string,
  countryName: string,
  location: LocationState
) => {
  if (location.level === 'africa') return true
  if (location.level === 'region') return regionName === location.region
  if (location.level === 'country') {
    const regionMatches = !location.region || !regionName || regionName === location.region
    return regionMatches && countryName === location.country
  }
  return false
}

const buildRegionLine = (location: LocationState) => {
  if (location.level === 'africa') return 'Region: Africa'
  if (location.level === 'region' && location.region) return `Region: ${location.region}`
  if (location.country) return `Region: ${location.country}`
  if (location.region) return `Region: ${location.region}`
  return null
}

const buildSelectionLine = (
  mapDisplayOption: MapDisplayOption,
  activeField: MapFilterField,
  selectedValueIds: Set<string>,
  legendValues: LegendValue[]
) => {
  if (mapDisplayOption === 'all' || selectedValueIds.size === 0) return null
  const labels = legendValues
    .filter((value) => selectedValueIds.has(value.id))
    .map((value) => value.label || value.id)
  if (!labels.length) return null
  const facetLabel = activeField.pluralTitle.toLowerCase()
  return `Showing only ${facetLabel}: ${labels.join(', ')}`
}

const appendProvinceRow = (
  rows: CsvRow[],
  includeMonth: boolean,
  year: number,
  monthLabel: string,
  node: RegionFacetCounts,
  summarize: SummarizeCounts,
  mapDisplayOption: MapDisplayOption,
  selectedValueIds: Set<string>,
  country: string,
  province?: string
) => {
  const summary = summarize(node, mapDisplayOption === 'all' ? undefined : selectedValueIds)
  const base = includeMonth
    ? ([year, monthLabel, country, province ?? ''] as CsvRow)
    : ([year, country, province ?? ''] as CsvRow)

  if (mapDisplayOption === 'all') {
    if (summary.total > 0) {
      rows.push([...base, summary.total])
    }
    return
  }

  summary.values.forEach((value) => {
    if (value.count > 0) {
      rows.push([...base, value.label, value.count])
    }
  })
}

const buildDataRows = (
  buckets: PathogenMonthlyRegionTree[],
  summarize: SummarizeCounts,
  mapDisplayOption: MapDisplayOption,
  selectedValueIds: Set<string>,
  location: LocationState
) => {
  const rows: CsvRow[] = []
  const includeMonth = buckets.length > 1 || buckets.some((bucket) => bucket.month !== 0)
  const sortedBuckets = [...buckets].sort((a, b) => {
    if (a.year === b.year) return a.month - b.month
    return a.year - b.year
  })

  sortedBuckets.forEach((bucket) => {
    const monthLabel = formatMonth(bucket.month)
    const year = bucket.year

    const countryToRegion = new Map<string, string>()
    bucket.tree.children?.forEach((subregion) => {
      subregion.children?.forEach((country) => {
        countryToRegion.set(country.name, subregion.name)
      })
    })

    bucket.tree.children?.forEach((subregion) => {
      subregion.children?.forEach((country) => {
        if (!matchesLocation(subregion.name, country.name, location)) return

        country.children?.forEach((province) => {
          appendProvinceRow(
            rows,
            includeMonth,
            year,
            monthLabel,
            province.counts,
            summarize,
            mapDisplayOption,
            selectedValueIds,
            country.name,
            province.name
          )
        })

        const unmatched = bucket.unmatchedProvinces?.[country.name]
        if (unmatched) {
          const aggregated = Object.values(unmatched).reduce<RegionFacetCounts>(
            (acc, counts) => mergeCounts(acc, counts),
            {
              total: 0,
              byValue: {},
            }
          )
          if (aggregated.total > 0) {
            appendProvinceRow(
              rows,
              includeMonth,
              year,
              monthLabel,
              aggregated,
              summarize,
              mapDisplayOption,
              selectedValueIds,
              country.name,
              'Unknown'
            )
          }
        }
      })
    })

    // Include unmatched provinces from countries that may not be present in the tree hierarchy
    if (bucket.unmatchedProvinces) {
      Object.entries(bucket.unmatchedProvinces).forEach(([countryName, provinces]) => {
        if (countryToRegion.has(countryName)) return // already included above
        const regionName = countryToRegion.get(countryName) ?? ''
        if (!matchesLocation(regionName, countryName, location)) return
        const aggregated = Object.values(provinces).reduce<RegionFacetCounts>(
          (acc, counts) => mergeCounts(acc, counts),
          {
            total: 0,
            byValue: {},
          }
        )
        if (aggregated.total > 0) {
          appendProvinceRow(
            rows,
            includeMonth,
            year,
            monthLabel,
            aggregated,
            summarize,
            mapDisplayOption,
            selectedValueIds,
            countryName,
            'Unknown'
          )
        }
      })
    }
  })

  return { rows, includeMonth }
}

const buildCsv = (rows: CsvRow[]): string =>
  rows
    .map((row) => row.map(escapeCsvValue).join(','))
    .join('\n')

const buildFilename = (pathogenSlug: string, now: Date) => {
  const safeSlug = pathogenSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
  const dateStamp = now.toISOString().split('T')[0]
  return `pathogen-map-report-${safeSlug || 'export'}-${dateStamp}.csv`
}

export const buildPathogenMapReport = (
  options: PathogenMapReportOptions
): { csv: string; filename: string } | null => {
  const {
    pathogenName,
    pathogenSlug,
    displayDateString,
    bucket,
    activeField,
    mapDisplayOption,
    selectedValueIds,
    legendValues,
    locationForData,
    summarizeCounts,
    now = new Date(),
  } = options

  const bucketsForReport = (options.buckets ?? (bucket ? [bucket] : [])).filter(
    (b): b is PathogenMonthlyRegionTree => Boolean(b)
  )
  if (!bucketsForReport.length) return null

  const headerRows: CsvRow[] = [
    [`${pathogenName} Isolates`],
    [displayDateString],
  ]

  const regionLine = buildRegionLine(locationForData)
  if (regionLine) headerRows.push([regionLine])

  const selectionLine = buildSelectionLine(
    mapDisplayOption,
    activeField,
    selectedValueIds,
    legendValues
  )
  if (selectionLine) headerRows.push([selectionLine])

  const { rows: dataRows, includeMonth } = buildDataRows(
    bucketsForReport,
    summarizeCounts,
    mapDisplayOption,
    selectedValueIds,
    locationForData
  )

  const isFaceted = mapDisplayOption !== 'all'
  const facetLabel = activeField.valueLabel || 'Lineage'
  const columns: CsvRow = isFaceted
    ? includeMonth
      ? ['Year', 'Month', 'Country', 'Province', facetLabel, 'Count']
      : ['Year', 'Country', 'Province', facetLabel, 'Count']
    : includeMonth
    ? ['Year', 'Month', 'Country', 'Province', 'Count']
    : ['Year', 'Country', 'Province', 'Count']

  const csv = buildCsv([...headerRows, columns, ...dataRows])
  const filename = buildFilename(pathogenSlug, now)
  return { csv, filename }
}

export const downloadPathogenMapReport = (options: PathogenMapReportOptions) => {
  if (typeof window === 'undefined') return null
  const result = buildPathogenMapReport(options)
  if (!result) return null
  const { csv, filename } = result

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)

  return result
}
