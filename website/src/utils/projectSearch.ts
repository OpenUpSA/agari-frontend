import { folioApi, type FolioSearchPayload } from '@/utils/apiClient'
import type { PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'

type ElasticTotal = number | { value: number; relation: string }

export interface ProjectSampleDocument extends Record<string, unknown> {
  id?: string
  isolate_id?: string
  sample_id?: string
  specimen_collector_sample_id?: string
  isolate_data?: Record<string, unknown>
  study_id?: string
  studyId?: string
  project_id?: string
  projectId?: string
  pathogenId?: string
  pathogenType?: string
  biosample_accession?: string
  sample_collected_by?: string
  sample_collection_date?: string
  purpose_of_sampling?: string
  geo_loc_name_country?: string
  geo_loc_name_state_province_territory?: string
  fasta_header_name?: string
  fasta_file_name?: string
  purpose_of_sequencing?: string
  sequencing_date?: string
  sequencing_instrument?: string
  reference_genome_accession?: string
}

interface FolioSearchHit<T = ProjectSampleDocument> {
  _id: string
  _source: T
  sort?: unknown[]
  highlight?: Record<string, unknown>
}

interface FolioSearchResponse<T = ProjectSampleDocument> {
  hits?: {
    total?: ElasticTotal
    hits: Array<FolioSearchHit<T>>
  }
  aggregations?: Record<string, unknown>
  took?: number
  timed_out?: boolean
  [key: string]: unknown
}

type SearchFilterPrimitive = string | number | boolean

export interface ProjectSearchFilter {
  field: string
  values: SearchFilterPrimitive | SearchFilterPrimitive[]
  mode?: 'and' | 'or'
  keyword?: boolean
}

export interface ProjectCaseSearchOptions {
  projectId?: string
  pathogenId?: string
  pathogenType?: string
  submissionId?: string
  publishedOnly?: boolean
  filters?: ProjectSearchFilter[]
  size?: number
  maxResults?: number
  sort?: Array<Record<string, unknown>>
  sourceFields?: string[]
  additionalMust?: Array<Record<string, unknown>>
  page?: number
  pageSize?: number
}

export interface ProjectCaseSearchResult {
  cases: PathogenCaseRow[]
  total: number
}

export interface ProjectCasePageResult extends ProjectCaseSearchResult {
  page: number
  pageSize: number
}

export interface CaseFieldAggregationOptions extends Omit<ProjectCaseSearchOptions, 'size' | 'maxResults' | 'sort' | 'sourceFields'> {
  field: string
  size?: number
  aggregationName?: string
  keyword?: boolean
}

export interface CaseFieldAggregationsOptions extends Omit<ProjectCaseSearchOptions, 'size' | 'maxResults' | 'sort' | 'sourceFields'> {
  fields: Array<{
    id: string
    field: string
    size?: number
    keyword?: boolean
    aggregationName?: string
  }>
}

export type CaseFieldAggregationsResult = Record<string, string[]>

export interface CaseFieldBoundsOptions extends Omit<ProjectCaseSearchOptions, 'size' | 'maxResults' | 'sort' | 'sourceFields'> {
  fields: Array<{
    id: string
    field: string
    aggregationName?: string
  }>
}

export type CaseFieldBoundsResult = Record<string, { min: number; max: number }>

export interface CaseBucketCountsOptions extends ProjectCaseSearchOptions {
  buckets: Record<string, Array<Record<string, unknown>>>
}

const defaultSearchPageSize = 500
const clampPageSize = (size?: number) => Math.min(Math.max(size ?? defaultSearchPageSize, 1), 1000)

const normalizeElasticTotal = (total?: ElasticTotal): number => {
  if (typeof total === 'number') return total
  if (total && typeof total === 'object' && typeof total.value === 'number') {
    return total.value
  }
  return 0
}

const ensureIsolateFieldPath = (field: string): string => {
  if (field.startsWith('isolate_data.')) {
    return field
  }
  return `isolate_data.${field}`
}

export const resolveKeywordField = (field: string, keyword?: boolean): string => {
  const baseField = ensureIsolateFieldPath(field)
  if (keyword === false) return baseField
  if (field.includes('.')) return baseField
  return `${baseField}.keyword`
}

const buildFilterClause = (filter: ProjectSearchFilter): Record<string, unknown> | null => {
  const values = Array.isArray(filter.values) ? filter.values : [filter.values]
  if (values.length === 0) return null

  const fieldName = resolveKeywordField(filter.field, filter.keyword)

  if (values.length === 1) {
    return { term: { [fieldName]: values[0] } }
  }

  if (filter.mode === 'or') {
    return { terms: { [fieldName]: values } }
  }

  return {
    bool: {
      must: values.map((value) => ({ term: { [fieldName]: value } })),
    },
  }
}

const buildSearchPayload = (
  options: ProjectCaseSearchOptions,
  pagination: { from: number; size: number }
): FolioSearchPayload => {
  const mustClauses = options.additionalMust ? [...options.additionalMust] : []
  const filterClauses: Record<string, unknown>[] = []

  if (options.projectId) {
    filterClauses.push({ term: { 'project_id.keyword': options.projectId } })
  }
  if (options.pathogenId) {
    filterClauses.push({ term: { 'pathogen_id.keyword': options.pathogenId } })
  }
  if (options.submissionId) {
    const submissionFields = [
      // 'submissionId.keyword',
      'submission_id.keyword',
      // 'uploadId.keyword',
      // 'upload_id.keyword',
      // 'analysisId.keyword',
      // 'analysis_id.keyword',
    ]
    filterClauses.push({
      bool: {
        should: submissionFields.map((field) => ({ term: { [field]: options.submissionId } })),
        minimum_should_match: 1,
      },
    })
  }
  if (options.publishedOnly !== false) {
    filterClauses.push({ term: { 'status.keyword': 'published' } })
  }
  if (options.filters) {
    options.filters.forEach((filter) => {
      const clause = buildFilterClause(filter)
      if (clause) {
        filterClauses.push(clause)
      }
    })
  }

  let query: Record<string, unknown>
  if (mustClauses.length > 0 || filterClauses.length > 0) {
    const boolQuery: Record<string, unknown> = {}
    if (mustClauses.length > 0) {
      boolQuery.must = mustClauses
    }
    if (filterClauses.length > 0) {
      boolQuery.filter = filterClauses
      // boolQuery.should = filterClauses
    }
    query = { bool: boolQuery }
  } else {
    query = { match_all: {} }
  }

  const payload: FolioSearchPayload = {
    query,
    from: pagination.from,
    size: pagination.size,
    track_total_hits: true,
  }

  if (options.sort) {
    payload.sort = options.sort
  }
  if (options.sourceFields) {
    payload._source = options.sourceFields
  }

  return payload
}

const executeSearch = async <T = ProjectSampleDocument>(payload: FolioSearchPayload): Promise<FolioSearchResponse<T>> => {
  const response = await folioApi.search(payload)
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Folio search failed: ${response.status} ${errorText}`)
  }
  return response.json() as Promise<FolioSearchResponse<T>>
}

const coerceString = (value: unknown): string => {
  if (value === null || value === undefined) {
    return ''
  }
  if (Array.isArray(value)) {
    return value.map((item) => coerceString(item)).filter(Boolean).join(', ')
  }
  return String(value)
}

const resolveSampleId = (hit: FolioSearchHit<ProjectSampleDocument>): string => {
  const source = hit._source || {}
  const isolateData = (source.isolate_data ?? {}) as Record<string, unknown>
  const candidate = (source.id ||
    source.sample_id ||
    isolateData.sample_id ||
    source.isolate_id ||
    isolateData.isolate_id ||
    source.specimen_collector_sample_id ||
    isolateData.specimen_collector_sample_id) as string | undefined
  if (candidate && candidate !== '') {
    return String(candidate)
  }
  if (hit._id) {
    return String(hit._id)
  }
  return `search-hit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const transformSearchHitToCaseRow = (
  hit: FolioSearchHit<ProjectSampleDocument>,
  fallbackPathogenType?: string
): PathogenCaseRow => {
  const source = hit._source || {}
  const isolateData = (source.isolate_data ?? {}) as Record<string, unknown>
  const getIsolateValue = (field: string): unknown =>
    isolateData[field] ?? (source as Record<string, unknown>)[field]
  const caseId = resolveSampleId(hit)

  // const record: PathogenCaseRow = {
  //   ...source,
  //   id: caseId,
  //   pathogenType: (source.pathogenType as string) || fallbackPathogenType || 'sarscov2',
  //   specimen_collector_sample_id: coerceString(getIsolateValue('specimen_collector_sample_id')),
  //   biosample_accession: coerceString(getIsolateValue('biosample_accession')),
  //   sample_collected_by: coerceString(getIsolateValue('sample_collected_by')),
  //   sample_collection_date: coerceString(getIsolateValue('sample_collection_date')),
  //   purpose_of_sampling: coerceString(getIsolateValue('purpose_of_sampling')),
  //   geo_loc_name_country: coerceString(getIsolateValue('geo_loc_name_country')),
  //   geo_loc_name_state_province_territory: coerceString(
  //     getIsolateValue('geo_loc_name_state_province_territory')
  //   ),
  //   isolate_id: coerceString(getIsolateValue('isolate_id')) || caseId,
  //   fasta_header_name: coerceString(getIsolateValue('fasta_header_name')),
  //   fasta_file_name: coerceString(getIsolateValue('fasta_file_name')),
  //   purpose_of_sequencing: coerceString(getIsolateValue('purpose_of_sequencing')),
  //   sequencing_date: coerceString(getIsolateValue('sequencing_date')),
  //   sequencing_instrument: coerceString(getIsolateValue('sequencing_instrument')),
  //   reference_genome_accession: coerceString(getIsolateValue('reference_genome_accession')),
  // }

  const record:PathogenCaseRow = {
    ...source,
    ...source?.isolate_data,
    id: caseId,
    pathogenType: (source.pathogenType as string) || fallbackPathogenType || 'sarscov2',
  }

  const projectIdentifier = coerceString(source.project_id || source.projectId)
  if (projectIdentifier) {
    ;(record as Record<string, unknown>).project_id = projectIdentifier
    ;(record as Record<string, unknown>).projectId = projectIdentifier
  }

  const studyIdentifier = coerceString(source.study_id || source.studyId)
  if (studyIdentifier) {
    ;(record as Record<string, unknown>).study_id = studyIdentifier
    ;(record as Record<string, unknown>).studyId = studyIdentifier
  }

  ;(record as Record<string, unknown>).pathogenId = source.pathogenId

  return record
}

export const searchProjectCases = async (options: ProjectCaseSearchOptions): Promise<ProjectCaseSearchResult> => {
  if (typeof options.page === 'number' || typeof options.pageSize === 'number') {
    const pageResult = await searchProjectCasesPage(options)
    return {
      cases: pageResult.cases,
      total: pageResult.total,
    }
  }

  const pageSize = clampPageSize(options.size)
  const maxResults = options.maxResults ?? pageSize
  const results: PathogenCaseRow[] = []
  let from = 0
  let totalHits = 0
  let fetchedAll = false

  while (!fetchedAll && results.length < maxResults) {
    try {
      const payload = buildSearchPayload(options, { from, size: pageSize })
      // console.log("SEARCH PROJECT CASES", payload)
    
      const response = await executeSearch<ProjectSampleDocument>(payload)
      if (totalHits === 0) {
        totalHits = normalizeElasticTotal(response.hits?.total)
      }
      const hits = response.hits?.hits || []
      if (hits.length === 0) {
        fetchedAll = true
        break
      }
      const mapped = hits.map((hit) => transformSearchHitToCaseRow(hit, options.pathogenType))
      results.push(...mapped)
      if (hits.length < pageSize) {
        fetchedAll = true
      } else {
        from += pageSize
      }
    } catch (error) {
      console.error('Error searching project cases:', error)
      break
    }
  }

  if (results.length > maxResults) {
    results.length = maxResults
  }

  return {
    cases: results,
    total: totalHits || results.length,
  }
}

export const searchProjectCasesPage = async (options: ProjectCaseSearchOptions): Promise<ProjectCasePageResult> => {
  const page = Math.max(options.page ?? 0, 0)
  const pageSize = clampPageSize(options.pageSize ?? options.size)
  const payload = buildSearchPayload(options, { from: page * pageSize, size: pageSize })
  const response = await executeSearch<ProjectSampleDocument>(payload)
  const totalHits = normalizeElasticTotal(response.hits?.total)
  const hits = response.hits?.hits || []
  const cases = hits.map((hit) => transformSearchHitToCaseRow(hit, options.pathogenType))
  return {
    cases,
    total: totalHits || cases.length,
    page,
    pageSize,
  }
}

export const countProjectCasesByBuckets = async (
  options: CaseBucketCountsOptions
): Promise<Record<string, number>> => {
  const payload = buildSearchPayload(options, { from: 0, size: 0 })
  payload.size = 0

  const aggregations = Object.entries(options.buckets || {}).reduce(
    (acc, [bucketName, clauses]) => {
      const effectiveClauses = Array.isArray(clauses) ? clauses.filter(Boolean) : []
      if (effectiveClauses.length > 0) {
        acc[bucketName] = { filter: { bool: { must: effectiveClauses } } }
      } else {
        acc[bucketName] = { filter: { match_all: {} } }
      }
      return acc
    },
    {} as Record<string, unknown>
  )

  if (Object.keys(aggregations).length > 0) {
    payload.aggs = aggregations
  }

  const response = await executeSearch<ProjectSampleDocument>(payload)
  const counts: Record<string, number> = {}

  if (response.aggregations) {
    Object.entries(response.aggregations).forEach(([bucketName, value]) => {
      const docCount = (value as { doc_count?: number } | undefined)?.doc_count
      if (typeof docCount === 'number') {
        counts[bucketName] = docCount
      }
    })
  }

  return counts
}

export const aggregateCaseFieldValues = async (options: CaseFieldAggregationOptions): Promise<string[]> => {
  const aggregationName = options.aggregationName || 'unique_values'
  try {
    const payload = buildSearchPayload(options, { from: 0, size: 0 })
    payload.size = 0
    const fieldName = resolveKeywordField(options.field, options.keyword)
    payload.aggs = {
      [aggregationName]: {
        terms: {
          field: fieldName,
          size: options.size ?? 1000,
        },
      },
    }

    const response = await executeSearch<ProjectSampleDocument>(payload)
    const buckets = (response.aggregations?.[aggregationName] as { buckets?: Array<{ key: string }> })?.buckets
    if (!Array.isArray(buckets)) {
      return []
    }
    return buckets
      .map((bucket) => bucket?.key)
      .filter((key): key is string => typeof key === 'string' && key.length > 0)
  } catch (error) {
    console.error('Error aggregating case field values:', error)
    return []
  }
}

export const aggregateCaseFieldValuesBatch = async (options: CaseFieldAggregationsOptions): Promise<CaseFieldAggregationsResult> => {
  if (!options.fields.length) return {}

  try {
    const payload = buildSearchPayload(options, { from: 0, size: 0 })
    payload.size = 0
    payload.aggs = {}
    options.fields.forEach((fieldConfig) => {
      const key = fieldConfig.aggregationName || fieldConfig.id
      const aggKey = `isolate_data.${key}`
      const aggField = resolveKeywordField(fieldConfig.field, fieldConfig.keyword)
      payload.aggs![aggKey] = {
        terms: {
          field: aggField,
          size: fieldConfig.size ?? 1000,
        },
      }
    })

    const response = await executeSearch<ProjectSampleDocument>(payload)
    const results: CaseFieldAggregationsResult = {}
    options.fields.forEach((fieldConfig) => {
      const key = fieldConfig.aggregationName || fieldConfig.id
      const aggKey = `isolate_data.${key}`
      const buckets = (response.aggregations?.[aggKey] as { buckets?: Array<{ key: string }> })?.buckets
      if (!Array.isArray(buckets)) {
        results[fieldConfig.id] = []
        return
      }
      results[fieldConfig.id] = buckets
        .map((bucket) => bucket?.key)
        .filter((bucketKey): bucketKey is string => typeof bucketKey === 'string' && bucketKey.length > 0)
    })
    return results
  } catch (error) {
    console.error('Error aggregating case field values (batch):', error)
    return {}
  }
}

export const aggregateCaseFieldBounds = async (options: CaseFieldBoundsOptions): Promise<CaseFieldBoundsResult> => {
  if (!options.fields.length) return {}
  try {
    const payload = buildSearchPayload(options, { from: 0, size: 0 })
    payload.size = 0
    payload.aggs = {}
    options.fields.forEach((fieldConfig) => {
      const key = fieldConfig.aggregationName || fieldConfig.id
      payload.aggs![key] = {
        stats: {
          field: fieldConfig.field,
        },
      }
    })

    const response = await executeSearch<ProjectSampleDocument>(payload)
    const results: CaseFieldBoundsResult = {}
    options.fields.forEach((fieldConfig) => {
      const key = fieldConfig.aggregationName || fieldConfig.id
      const bucket = response.aggregations?.[key] as { min?: number; max?: number } | undefined
      results[fieldConfig.id] = {
        min: typeof bucket?.min === 'number' ? bucket.min : 0,
        max: typeof bucket?.max === 'number' ? bucket.max : 0,
      }
    })
    return results
  } catch (error) {
    console.error('Error aggregating case bounds:', error)
    const fallback: CaseFieldBoundsResult = {}
    options.fields.forEach((fieldConfig) => {
      fallback[fieldConfig.id] = { min: 0, max: 0 }
    })
    return fallback
  }
}
