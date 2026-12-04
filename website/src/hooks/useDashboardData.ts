import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import africaTree from '@/constants/provinces'
import { MAP_FILTER_FIELDS, type MapFilterFieldId } from '@/constants/mapFilters'
import { COUNTRY_ALIASES, normalizeCountryKey, normalizeLabel, normalizeProvinceKey } from '@/constants/locationAliases'
import { folioApi, type FolioSearchPayload } from '@/utils/apiClient'

const AGG_KEY = 'monthly_geo_lineage_pathogen_counts'
//: Dashboard-card composite: ``status`` exists on every matched document,
//: so every pathogen gets cards and totals whatever facet fields it has.
//: (The composite sources send ``missing_bucket``, which the platform keeps,
//: so a document with an empty facet still counts towards its place.)
const CARD_FACET = { id: 'cards', sourceField: 'status.keyword' } as const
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

export interface RegionFacetCounts {
  total: number
  byValue: Record<string, number>
}

export interface RegionNodeWithCounts {
  name: string
  counts: RegionFacetCounts
  children?: RegionNodeWithCounts[]
}

export interface PathogenMonthlyRegionTree {
  year: number
  month: number
  tree: RegionNodeWithCounts
  unmatchedProvinces?: Record<string, Record<string, RegionFacetCounts>> // country -> province -> counts
}

export interface RegionTreeAggregations {
  months: Array<{ year: number; month: number }>
  byPathogen: Record<string, PathogenMonthlyRegionTree[]>
}

type FacetKey = MapFilterFieldId

export interface UseDashboardDataResult {
  rowsByFacet: Record<string, DashboardRow[]>
  strings: string[]
  minYear: number
  maxYear: number
  decodeRow: (row: DashboardRow) => DashboardRowExpanded
  getAggDashData: (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date }) => DashboardAggregations
  getRegionAggData: (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date; facetId?: FacetKey }) => RegionTreeAggregations
  isLoading: boolean
  isFetching: boolean
  error: unknown
  refetch: () => void
}

const buildCompositeSources = (facetField: string) => (afterKey?: Record<string, unknown>) => {
  const composite: Record<string, unknown> = {
    size: PAGE_SIZE,
    sources: [
      { sample_month: { date_histogram: { field: 'sample_collection_date', calendar_interval: 'month', format: 'yyyy-MM', missing_bucket: true } } },
      { country: { terms: { field: 'geo_loc_name_country.keyword', missing_bucket: true } } },
      { state_or_province: { terms: { field: 'geo_loc_name_state_province_territory.keyword', missing_bucket: true } } },
      { facet_value: { terms: { field: facetField, missing_bucket: true } } },
      { pathogen_id: { terms: { field: 'pathogen_id.keyword', missing_bucket: true } } },
    ],
  }
  if (afterKey) composite.after = afterKey
  return composite
}

const buildPayload = (afterKeys?: Record<string, Record<string, unknown>>): FolioSearchPayload => {
  const aggEntries: Record<string, unknown> = {}
  Object.values(MAP_FILTER_FIELDS)
    .filter((f) => f.sourceField)
    .forEach((f) => {
      const key = `${AGG_KEY}_${f.id}`
      aggEntries[key] = {
        composite: buildCompositeSources(f.sourceField!)(afterKeys?.[f.id]),
      }
    })
  aggEntries[`${AGG_KEY}_${CARD_FACET.id}`] = {
    composite: buildCompositeSources(CARD_FACET.sourceField)(afterKeys?.[CARD_FACET.id]),
  }

  return {
    size: 0,
    query: {
      bool: {
        must: [{ term: { 'status.keyword': 'published' } }],
      },
    },
    aggs: aggEntries,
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

const fetchDashboardBuckets = async (): Promise<{ rowsByFacet: Record<string, DashboardRow[]>; strings: string[] }> => {
  const rowsByFacet: Record<string, DashboardRow[]> = {}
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

  let afterKeys: Record<string, Record<string, unknown>> | undefined
  let keepPaging = true

  const facetEntries: Array<{ id: string; sourceField?: string }> = [
    ...(Object.values(MAP_FILTER_FIELDS).filter((f) => f.sourceField) as Array<
      typeof MAP_FILTER_FIELDS[FacetKey]
    >),
    CARD_FACET,
  ]

  while (keepPaging) {
    const payload = buildPayload(afterKeys)
    const response = await folioApi.search(payload)
    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      throw new Error(`Folio search failed: ${response.status} ${errorText}`)
    }
    const body = await response.json()
    keepPaging = false
    afterKeys = {}

    facetEntries.forEach((facet) => {
      const aggKey = `${AGG_KEY}_${facet.id}`
      const agg = body.aggregations?.[aggKey] as
        | {
            buckets?: Array<{
              key?: Record<string, unknown>
              doc_count?: number
            }>
            after_key?: Record<string, unknown>
          }
        | undefined

      const buckets = agg?.buckets ?? []
      if (!rowsByFacet[facet.id as FacetKey]) rowsByFacet[facet.id as FacetKey] = []

      buckets.forEach((bucket) => {
        const key = bucket.key || {}
        const { year, month } = parseMonth(key.sample_month)
        const countryId = getStringId(key.country)
        const stateId = getStringId(key.state_or_province)
        const valueId = getStringId(key.facet_value)
        const pathogenId = getStringId(key.pathogen_id)
        const count = typeof bucket.doc_count === 'number' ? bucket.doc_count : 0
        rowsByFacet[facet.id as FacetKey].push([year, month, countryId, stateId, valueId, pathogenId, count])
      })

      afterKeys![facet.id] = agg?.after_key
      if (agg?.after_key && buckets.length > 0) keepPaging = true
    })
  }

  return { rowsByFacet, strings }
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
  const counts: RegionFacetCounts = { total: 0, byValue: {} }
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

const addCounts = (node: RegionNodeWithCounts | undefined, valueId: string, count: number) => {
  if (!node || !count) return
  node.counts.total += count
  const valueKey = valueId?.trim() || 'Unknown'
  node.counts.byValue[valueKey] = (node.counts.byValue[valueKey] ?? 0) + count
}

const mergeFacetCounts = (node: RegionNodeWithCounts | undefined, counts: RegionFacetCounts) => {
  if (!node || !counts.total) return
  node.counts.total += counts.total
  Object.entries(counts.byValue).forEach(([valueId, value]) => {
    const valueKey = valueId?.trim() || 'Unknown'
    node.counts.byValue[valueKey] = (node.counts.byValue[valueKey] ?? 0) + value
  })
}

const rollupAndPrune = (node: RegionNodeWithCounts): RegionNodeWithCounts | null => {
  const childResults = node.children
    ?.map((child) => rollupAndPrune(child))
    .filter((child): child is RegionNodeWithCounts => Boolean(child)) ?? []

  let total = node.counts.total
  const byValue: Record<string, number> = { ...node.counts.byValue }

  childResults.forEach((child) => {
    total += child.counts.total
    Object.entries(child.counts.byValue).forEach(([valueId, value]) => {
      byValue[valueId] = (byValue[valueId] ?? 0) + value
    })
  })

  node.children = childResults.length ? childResults : undefined
  node.counts.total = total
  node.counts.byValue = byValue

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
  const rowsByFacet = query.data?.rowsByFacet ?? {}

  const { minYear, maxYear } = React.useMemo(() => {
    const anyRows = Object.values(rowsByFacet).flat()
    if (!anyRows.length) {
      const thisYear = new Date().getFullYear()
      return { minYear: thisYear, maxYear: thisYear }
    }
    let min = 9999
    let max = 0
    anyRows.forEach((r) => {
      const y = r[0]
      if (y < min) min = y
      if (y > max) max = y
    })
    return { minYear: min, maxYear: max }
  }, [rowsByFacet])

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

      const rows = rowsByFacet.cards ?? rowsByFacet.lineage ?? []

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
    [rowsByFacet, strings]
  )

  const getRegionAggData = React.useCallback(
    (options?: { type?: 'rolling' | 'year'; year?: number; now?: Date; facetId?: FacetKey }): RegionTreeAggregations => {
      const type = options?.type ?? 'rolling'
      const facetId = (options?.facetId ?? 'lineage') as FacetKey
      const rows = rowsByFacet[facetId] ?? rowsByFacet.lineage ?? []

      const { months, monthIndexAsc, totalIndex } = buildMonthWindow({
        type,
        year: options?.year,
        now: options?.now,
      })

      const byPathogen: Record<string, { year: number; month: number; tree: RegionNodeWithCounts; lookup: RegionLookup; unmatched: Record<string, Record<string, RegionFacetCounts>> }[]> = {}

      const ensureBuckets = (pathogenKey: string) => {
        if (byPathogen[pathogenKey]) return byPathogen[pathogenKey]
        byPathogen[pathogenKey] = months.map(({ year, month }) => {
          const { tree, lookup } = buildRegionTreeWithLookup()
          return { year, month, tree, lookup, unmatched: {} }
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
        const valueId = strings[lineageId] ?? ''
        const countryRaw = strings[countryId] ?? ''
        const provinceRaw = strings[stateId] ?? ''
        const normalizedCountryKey = normalizeCountryKey(countryRaw)
        const normalizedProvinceKey = normalizeProvinceKey(provinceRaw)
        const provinceKey = provinceRaw ? normalizedProvinceKey || provinceRaw : 'Unknown'

        const applyToBucket = (bucketIndex: number) => {
          const bucket = buckets[bucketIndex]
          const provinceNode = provinceRaw
            ? bucket.lookup.provinceIndex.get(normalizedCountryKey)?.get(normalizedProvinceKey)
            : undefined
          const countryNode =
            bucket.lookup.countries.get(countryRaw) || bucket.lookup.countryIndex.get(normalizedCountryKey)
          const targetNode = provinceNode ?? countryNode

          if (provinceNode) {
            addCounts(provinceNode, valueId, count)
            return
          }

          const recordUnmatched = () => {
            const byCountry = bucket.unmatched[countryRaw || 'Unknown'] || (bucket.unmatched[countryRaw || 'Unknown'] = {})
            const provinceCounts = byCountry[provinceKey] || (byCountry[provinceKey] = { total: 0, byValue: {} })
            addCounts({ name: provinceRaw || 'Unknown', counts: provinceCounts }, valueId, count)
            if (process.env.NODE_ENV !== 'production' && count > 0) {
              console.debug('Unmatched province count', {
                country: countryRaw || 'Unknown',
                province: provinceRaw || 'Unknown',
                count,
                valueId,
              })
            }
          }

          if (countryNode) {
            addCounts(countryNode, valueId, count)
            recordUnmatched()
            return
          }

          recordUnmatched()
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
              mergeFacetCounts(targetProvince, provinceNode.counts)
            })
          })

          monthlyBucket.lookup.countries.forEach((countryNode, countryName) => {
            const targetCountry =
              totalBucket.lookup.countries.get(countryName) ??
              totalBucket.lookup.countryIndex.get(normalizeCountryKey(countryName))
            mergeFacetCounts(targetCountry, countryNode.counts)
          })

          Object.entries(monthlyBucket.unmatched).forEach(([countryName, provinces]) => {
            const totalCountry = (totalBucket.unmatched[countryName] ||= {})
            Object.entries(provinces).forEach(([provinceKey, counts]) => {
              const totalCounts = (totalCountry[provinceKey] ||= { total: 0, byValue: {} })
              mergeFacetCounts({ name: provinceKey, counts: totalCounts }, counts)
            })
          })
        }
      })

      const cleaned: Record<string, PathogenMonthlyRegionTree[]> = {}

      Object.entries(byPathogen).forEach(([pathogenKey, buckets]) => {
        cleaned[pathogenKey] = buckets.map(({ year, month, tree, unmatched }) => {
          const rollupOnly = (node: RegionNodeWithCounts): RegionNodeWithCounts => {
            const childResults = node.children?.map(child => rollupOnly(child)) ?? []
            let total = node.counts.total
            const byValue: Record<string, number> = { ...node.counts.byValue }

            childResults.forEach((child) => {
              total += child.counts.total
              Object.entries(child.counts.byValue).forEach(([valueId, value]) => {
                byValue[valueId] = (byValue[valueId] ?? 0) + value
              })
            })

            node.children = childResults.length ? childResults : undefined
            node.counts.total = total
            node.counts.byValue = byValue
            return node
          }

          const rolledUp = rollupOnly(tree)
          return { year, month, tree: rolledUp, unmatchedProvinces: unmatched }
        })
      })

      return { months, byPathogen: cleaned }
    },
    [rowsByFacet, strings]
  )

  return {
    rowsByFacet,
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
