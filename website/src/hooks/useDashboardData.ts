import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import africaTree from '@/constants/provinces'
import { COUNTRY_ALIASES, normalizeCountryKey, normalizeLabel, normalizeProvinceKey } from '@/constants/locationAliases'
import { folioApi, type FolioSearchPayload } from '@/utils/apiClient'

const AGG_KEY = 'monthly_geo_lineage_pathogen_counts'
const PAGE_SIZE = 1000

type DashboardRow = [number, number, number, number, number, number, number]

export interface DashboardRowExpanded {
  year: number
  month: number
  country: string
  stateOrProvince: string
  lineageName: string
  pathogenId: string
  count: number
}

export interface PathogenMonthlyCountries {
  year: number
  month: number
  countries: Record<string, number>
}

export interface DashboardAggregations {
  months: Array<{ year: number; month: number }>
  byPathogen: Record<string, PathogenMonthlyCountries[]>
}

export interface RegionLineageCounts {
  total: number
  byLineage: Record<string, number>
}

export interface RegionNodeWithCounts {
  name: string
  counts: RegionLineageCounts
  children?: RegionNodeWithCounts[]
}

export interface PathogenMonthlyRegionTree {
  year: number
  month: number
  tree: RegionNodeWithCounts
}

export interface RegionTreeAggregations {
  months: Array<{ year: number; month: number }>
  byPathogen: Record<string, PathogenMonthlyRegionTree[]>
}

export interface UseDashboardDataResult {
  rows: DashboardRow[]
  strings: string[]
  minYear: number
  maxYear: number
  decodeRow: (row: DashboardRow) => DashboardRowExpanded
  getAggDashData: (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date }) => DashboardAggregations
  getRegionAggData: (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date }) => RegionTreeAggregations
  isLoading: boolean
  isFetching: boolean
  error: unknown
  refetch: () => void
}

const buildPayload = (afterKey?: Record<string, unknown>): FolioSearchPayload => {
  const composite: Record<string, unknown> = {
    size: PAGE_SIZE,
    sources: [
      { sample_month: { date_histogram: { field: 'sample_collection_date', calendar_interval: 'month', format: 'yyyy-MM', missing_bucket: true } } },
      { country: { terms: { field: 'geo_loc_name_country.keyword', missing_bucket: true } } },
      { state_or_province: { terms: { field: 'geo_loc_name_state_province_territory.keyword', missing_bucket: true } } },
      { lineage_name: { terms: { field: 'lineage_clade_name.keyword', missing_bucket: true } } },
      { pathogen_id: { terms: { field: 'pathogen_id.keyword', missing_bucket: true } } },
    ],
  }

  if (afterKey) {
    composite.after = afterKey
  }

  return {
    size: 0,
    query: { 
      bool: {
        must: [
          { term: {"status.keyword": "published"} },
          // { term: {"status.visibility": "public"} }
        ]
      },
    },
    aggs: {
      [AGG_KEY]: {
        composite,
      },
    },
  }
}

const parseMonth = (value: unknown): { year: number; month: number } => {
  if (typeof value !== 'string' || value.length < 7) {
    return { year: 0, month: 0 }
  }
  const [yearStr, monthStr] = value.split('-')
  const year = Number.parseInt(yearStr ?? '', 10) || 0
  const month = Number.parseInt(monthStr ?? '', 10) || 0
  return { year, month }
}

const fetchDashboardBuckets = async (): Promise<{ rows: DashboardRow[]; strings: string[] }> => {
  const rows: DashboardRow[] = []
  const strings: string[] = []
  const stringToId = new Map<string, number>()

  const getStringId = (input: unknown): number => {
    const value = typeof input === 'string' ? input : ''
    const existing = stringToId.get(value)
    if (existing !== undefined) return existing
    const id = strings.length
    strings.push(value)
    stringToId.set(value, id)
    return id
  }

  let afterKey: Record<string, unknown> | undefined
  let keepPaging = true

  while (keepPaging) {
    const payload = buildPayload(afterKey)
    const response = await folioApi.search(payload)
    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      throw new Error(`Folio search failed: ${response.status} ${errorText}`)
    }
    const body = await response.json()
    const agg = body.aggregations?.[AGG_KEY] as
      | {
          buckets?: Array<{
            key?: Record<string, unknown>
            doc_count?: number
          }>
          after_key?: Record<string, unknown>
        }
      | undefined

    const buckets = agg?.buckets ?? []
    buckets.forEach((bucket) => {
      const key = bucket.key || {}
      const { year, month } = parseMonth(key.sample_month)
      const countryId = getStringId(key.country)
      const stateId = getStringId(key.state_or_province)
      const lineageId = getStringId(key.lineage_name)
      const pathogenId = getStringId(key.pathogen_id)
      const count = typeof bucket.doc_count === 'number' ? bucket.doc_count : 0
      rows.push([year, month, countryId, stateId, lineageId, pathogenId, count])
    })

    afterKey = agg?.after_key
    keepPaging = Boolean(afterKey) && buckets.length > 0
  }

  return { rows, strings }
}

type ProvinceNode = {
  name: string
  type: 'continent' | 'subregion' | 'country' | 'province'
  children?: ProvinceNode[]
}

type RegionLookup = {
  subregions: Map<string, RegionNodeWithCounts>
  countries: Map<string, RegionNodeWithCounts>
  provinces: Map<string, Map<string, RegionNodeWithCounts>>
  countryIndex: Map<string, RegionNodeWithCounts>
  provinceIndex: Map<string, Map<string, RegionNodeWithCounts>>
}

type MonthWindow = {
  months: Array<{ year: number; month: number }>
  monthIndexAsc: Map<string, number>
  totalIndex: number
}

const buildMonthWindow = (options: { type: 'rolling' | 'year'; year?: number; now?: Date }): MonthWindow => {
  const monthlyMonths: Array<{ year: number; month: number }> = []

  if (options.type === 'year') {
    const targetYear = options.year ?? new Date().getFullYear()
    for (let m = 1; m <= 12; m++) {
      monthlyMonths.push({ year: targetYear, month: m })
    }
  } else {
    const now = options.now ?? new Date()
    const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    for (let i = 0; i < 12; i += 1) {
      const year = cursor.getUTCFullYear()
      const month = cursor.getUTCMonth() + 1
      monthlyMonths.push({ year, month })
      cursor.setUTCMonth(cursor.getUTCMonth() - 1)
    }
    monthlyMonths.reverse()
  }

  const monthsWithTotal = [...monthlyMonths, { year: monthlyMonths[monthlyMonths.length - 1].year, month: 0 }]
  const totalIndex = monthsWithTotal.length - 1
  const monthIndexAsc = new Map<string, number>()
  monthlyMonths.forEach((m, idx) => {
    monthIndexAsc.set(`${m.year}-${String(m.month).padStart(2, '0')}`, idx)
  })

  return { months: monthsWithTotal, monthIndexAsc, totalIndex }
}

const cloneRegionTree = (
  node: ProvinceNode,
  lookup: RegionLookup,
  countryContext?: { name: string; normalized: string }
): RegionNodeWithCounts => {
  const counts: RegionLineageCounts = { total: 0, byLineage: {} }
  const copy: RegionNodeWithCounts = { name: node.name, counts }

  if (node.type === 'subregion') {
    lookup.subregions.set(node.name, copy)
  }
  if (node.type === 'country') {
    lookup.countries.set(node.name, copy)
    const normalizedCountry = normalizeCountryKey(node.name)
    lookup.countryIndex.set(normalizedCountry, copy)
    countryContext = { name: node.name, normalized: normalizedCountry }
  }
  if (node.type === 'province' && countryContext) {
    const map = lookup.provinces.get(countryContext.name) ?? new Map<string, RegionNodeWithCounts>()
    map.set(node.name, copy)
    lookup.provinces.set(countryContext.name, map)

    const provinceIndex = lookup.provinceIndex.get(countryContext.normalized) ?? new Map<string, RegionNodeWithCounts>()
    provinceIndex.set(normalizeProvinceKey(node.name), copy)
    lookup.provinceIndex.set(countryContext.normalized, provinceIndex)
  }

  if (node.children?.length) {
    copy.children = node.children.map((child) => cloneRegionTree(child, lookup, countryContext))
  }

  return copy
}

const buildRegionTreeWithLookup = (): { tree: RegionNodeWithCounts; lookup: RegionLookup } => {
  const lookup: RegionLookup = {
    subregions: new Map(),
    countries: new Map(),
    provinces: new Map(),
    countryIndex: new Map(),
    provinceIndex: new Map(),
  }
  const tree = cloneRegionTree(africaTree as ProvinceNode, lookup)
  return { tree, lookup }
}

export const createEmptyRegionTree = (): RegionNodeWithCounts => buildRegionTreeWithLookup().tree

const addCounts = (node: RegionNodeWithCounts | undefined, lineage: string, count: number) => {
  if (!node || !count) return
  node.counts.total += count
  const lineageKey = lineage?.trim() || 'Unknown lineage'
  node.counts.byLineage[lineageKey] = (node.counts.byLineage[lineageKey] ?? 0) + count
}

const mergeLineageCounts = (node: RegionNodeWithCounts | undefined, counts: RegionLineageCounts) => {
  if (!node || !counts.total) return
  node.counts.total += counts.total
  Object.entries(counts.byLineage).forEach(([lineage, value]) => {
    const lineageKey = lineage?.trim() || 'Unknown lineage'
    node.counts.byLineage[lineageKey] = (node.counts.byLineage[lineageKey] ?? 0) + value
  })
}

const rollupAndPrune = (node: RegionNodeWithCounts): RegionNodeWithCounts | null => {
  const childResults = node.children
    ?.map((child) => rollupAndPrune(child))
    .filter((child): child is RegionNodeWithCounts => Boolean(child)) ?? []

  let total = node.counts.total
  const byLineage: Record<string, number> = { ...node.counts.byLineage }

  childResults.forEach((child) => {
    total += child.counts.total
    Object.entries(child.counts.byLineage).forEach(([lineage, value]) => {
      byLineage[lineage] = (byLineage[lineage] ?? 0) + value
    })
  })

  node.children = childResults.length ? childResults : undefined
  node.counts.total = total
  node.counts.byLineage = byLineage

  if (total === 0 && !node.children?.length) {
    return null
  }

  return node
}

export const useDashboardData = (): UseDashboardDataResult => {
  const query = useQuery({
    queryKey: ['dashboard-data'],
    queryFn: fetchDashboardBuckets,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const strings = query.data?.strings ?? []
  const rows = query.data?.rows ?? []

  const { minYear, maxYear } = React.useMemo(() => {
    if (!rows.length) {
      const thisYear = new Date().getFullYear()
      return { minYear: thisYear, maxYear: thisYear }
    }
    let min = 9999
    let max = 0
    rows.forEach((r) => {
      const y = r[0]
      if (y < min) min = y
      if (y > max) max = y
    })
    return { minYear: min, maxYear: max }
  }, [rows])

  const decodeRow = React.useCallback(
    (row: DashboardRow): DashboardRowExpanded => {
      const [year, month, countryId, stateId, lineageId, pathogenId, count] = row
      return {
        year,
        month,
        country: strings[countryId] ?? '',
        stateOrProvince: strings[stateId] ?? '',
        lineageName: strings[lineageId] ?? '',
        pathogenId: strings[pathogenId] ?? '',
        count,
      }
    },
    [strings]
  )

  const getAggDashData = React.useCallback(
    (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date }): DashboardAggregations => {
      const type = options?.type ?? 'rolling'
      const { months, monthIndexAsc, totalIndex } = buildMonthWindow({
        type,
        year: options?.year,
        now: options?.now,
      })

      const byPathogen: Record<string, PathogenMonthlyCountries[]> = {}

      rows.forEach(([year, month, countryId, _stateId, _lineageId, pathogenId, count]) => {
        const monthKey = `${year}-${String(month).padStart(2, '0')}`
        const targetIndex = monthIndexAsc.get(monthKey)
        if (targetIndex === undefined) return

        const pathogen = strings[pathogenId] ?? ''
        if (!pathogen) return

        const country = strings[countryId] ?? ''
        const pathogenMonths =
          byPathogen[pathogen] ||
          (byPathogen[pathogen] = months.map(({ year: y, month: m }) => ({
            year: y,
            month: m,
            countries: {},
          })))

        const bucket = pathogenMonths[targetIndex]
        bucket.countries[country] = (bucket.countries[country] ?? 0) + count
      })

      // Ensure all months have at least an empty object for countries if they were initialized
      // (The initialization loop already does this, but let's be sure we aren't missing anything)

      Object.values(byPathogen).forEach((pathogenMonths) => {
        const totalBucket = pathogenMonths[totalIndex]
        totalBucket.countries = {}

        for (let idx = 0; idx < totalIndex; idx += 1) {
          const monthlyBucket = pathogenMonths[idx]
          Object.entries(monthlyBucket.countries).forEach(([country, value]) => {
            totalBucket.countries[country] = (totalBucket.countries[country] ?? 0) + value
          })
        }
      })

      return { months, byPathogen }
    },
    [rows, strings]
  )

  const getRegionAggData = React.useCallback(
    (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date }): RegionTreeAggregations => {
      const type = options?.type ?? 'rolling'
      const { months, monthIndexAsc, totalIndex } = buildMonthWindow({
        type,
        year: options?.year,
        now: options?.now,
      })

      const byPathogen: Record<string, { year: number; month: number; tree: RegionNodeWithCounts; lookup: RegionLookup }[]> = {}

      const ensureBuckets = (pathogenKey: string) => {
        if (byPathogen[pathogenKey]) return byPathogen[pathogenKey]
        byPathogen[pathogenKey] = months.map(({ year, month }) => {
          const { tree, lookup } = buildRegionTreeWithLookup()
          return { year, month, tree, lookup }
        })
        return byPathogen[pathogenKey]
      }

      rows.forEach(([year, month, countryId, stateId, lineageId, pathogenId, count]) => {
        const monthKey = `${year}-${String(month).padStart(2, '0')}`
        const targetIndex = monthIndexAsc.get(monthKey)
        if (targetIndex === undefined) return

        const pathogenKey = strings[pathogenId] ?? ''
        if (!pathogenKey) return

        const buckets = ensureBuckets(pathogenKey)
        const lineage = strings[lineageId] ?? ''
        const countryRaw = strings[countryId] ?? ''
        const provinceRaw = strings[stateId] ?? ''
        const normalizedCountryKey = normalizeCountryKey(countryRaw)
        const normalizedProvinceKey = normalizeProvinceKey(provinceRaw)

        const applyToBucket = (bucketIndex: number) => {
          const bucket = buckets[bucketIndex]
          const provinceNode = provinceRaw
            ? bucket.lookup.provinceIndex.get(normalizedCountryKey)?.get(normalizedProvinceKey)
            : undefined
          const countryNode =
            bucket.lookup.countries.get(countryRaw) || bucket.lookup.countryIndex.get(normalizedCountryKey)
          const targetNode = provinceNode ?? countryNode

          addCounts(targetNode ?? countryNode, lineage, count)
        }

        applyToBucket(targetIndex)
      })

      Object.values(byPathogen).forEach((buckets) => {
        const totalBucket = buckets[totalIndex]

        for (let idx = 0; idx < totalIndex; idx += 1) {
          const monthlyBucket = buckets[idx]

          monthlyBucket.lookup.provinces.forEach((provinceMap, countryName) => {
            const totalProvinceMap =
              totalBucket.lookup.provinces.get(countryName) ??
              totalBucket.lookup.provinceIndex.get(normalizeCountryKey(countryName))
            provinceMap.forEach((provinceNode, provinceName) => {
              const targetProvince =
                totalProvinceMap?.get(provinceName) ??
                totalBucket.lookup.provinceIndex
                  .get(normalizeCountryKey(countryName))
                  ?.get(normalizeProvinceKey(provinceName))
              mergeLineageCounts(targetProvince, provinceNode.counts)
            })
          })

          monthlyBucket.lookup.countries.forEach((countryNode, countryName) => {
            const targetCountry =
              totalBucket.lookup.countries.get(countryName) ??
              totalBucket.lookup.countryIndex.get(normalizeCountryKey(countryName))
            mergeLineageCounts(targetCountry, countryNode.counts)
          })
        }
      })

      const cleaned: Record<string, PathogenMonthlyRegionTree[]> = {}

      Object.entries(byPathogen).forEach(([pathogenKey, buckets]) => {
        cleaned[pathogenKey] = buckets.map(({ year, month, tree }) => {

          const rollupOnly = (node: RegionNodeWithCounts): RegionNodeWithCounts => {
             const childResults = node.children?.map(child => rollupOnly(child)) ?? []
             
             let total = node.counts.total
             const byLineage: Record<string, number> = { ...node.counts.byLineage }

             childResults.forEach((child) => {
                total += child.counts.total
                Object.entries(child.counts.byLineage).forEach(([lineage, value]) => {
                  byLineage[lineage] = (byLineage[lineage] ?? 0) + value
                })
              })
              
              node.children = childResults.length ? childResults : undefined
              node.counts.total = total
              node.counts.byLineage = byLineage
              return node
          }

          const rolledUp = rollupOnly(tree)
          return { year, month, tree: rolledUp }
        })
      })

      return { months, byPathogen: cleaned }
    },
    [rows, strings]
  )

  return {
    rows,
    strings,
    minYear,
    maxYear,
    decodeRow,
    getAggDashData,
    getRegionAggData,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  }
}
