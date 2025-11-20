import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { projectService } from '@/services/projectService'
import type { FilterRegistry } from '@/components/custom/grid/filters/registry'
import type { PathogenCaseRow, PathogenType } from '@/components/custom/grid/pathogenColumns/types'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { DataGridSorting, GridPaginationState } from '@/components/custom/grid/DataGrid'

const SORTING_ENABLED = false

interface UsePathogenCasesDataScope {
  projectId?: string
  pathogenId?: string
  pathogenType?: PathogenType
  submissionId?: string
  publishedOnly?: boolean
}

export interface UsePathogenCasesDataOptions {
  registry: FilterRegistry<PathogenCaseRow>
  columns: ColumnDef<PathogenCaseRow>[]
  scope: UsePathogenCasesDataScope
  enabled?: boolean
  initialPageSize?: number
  initialSort?: DataGridSorting
  additionalMust?: Array<Record<string, unknown>>
}

export interface UsePathogenCasesDataResult {
  rows: PathogenCaseRow[]
  total: number
  pagination: GridPaginationState
  setPagination: React.Dispatch<React.SetStateAction<GridPaginationState>>
  sorting: DataGridSorting | null
  setSorting: React.Dispatch<React.SetStateAction<DataGridSorting | null>>
  isLoading: boolean
  isFetching: boolean
  pageCount: number
  refetch: () => void
}

export function usePathogenCasesData({
  registry,
  columns,
  scope,
  enabled = true,
  initialPageSize = 25,
  initialSort,
  additionalMust,
}: UsePathogenCasesDataOptions): UsePathogenCasesDataResult {
  const [pagination, setPagination] = React.useState<GridPaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  })
  const [sorting, setSorting] = React.useState<DataGridSorting | null>(
    SORTING_ENABLED ? initialSort ?? null : null
  )

  const filterSignature = registry.signature
  const queryPayload = React.useMemo(() => registry.getQueryPayload(), [registry, filterSignature])

  React.useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }, [filterSignature, scope.projectId, scope.pathogenId, scope.submissionId])

  const sortClause = React.useMemo(() => {
    if (!SORTING_ENABLED || !sorting) return undefined
    const field =
      columns.find((col) => col.id === sorting.columnId)?.sortField ?? sorting.columnId
    if (!field) return undefined
    return { [field]: { order: sorting.direction } }
  }, [sorting, columns])

  const combinedMust = React.useMemo(() => {
    const clauses = queryPayload.clauses || []
    if (!additionalMust || additionalMust.length === 0) return clauses
    return [...clauses, ...additionalMust]
  }, [queryPayload.clauses, additionalMust])

  const queryClient = useQueryClient()
  queryClient.setDefaultOptions({
    queries: { placeholderData: (prev:any) => prev }
  })
  const casesQuery = useQuery({
    queryKey: [
      'pathogen-cases',
      scope.projectId,
      scope.pathogenId,
      scope.pathogenType,
      scope.submissionId,
      pagination.pageIndex,
      pagination.pageSize,
      sortClause,
      filterSignature,
      combinedMust,
    ],
    queryFn: async () => {
      return projectService.searchProjectCasesPage({
        projectId: scope.projectId,
        pathogenId: scope.pathogenId,
        pathogenType: scope.pathogenType,
        submissionId: scope.submissionId,
        publishedOnly: scope.publishedOnly,
        filters: queryPayload.filters,
        additionalMust: combinedMust,
        page: pagination.pageIndex,
        pageSize: pagination.pageSize,
        sort: sortClause ? [sortClause] : undefined,
      })
    },
    enabled: enabled && (!!scope.projectId || !!scope.pathogenId || !!scope.submissionId),
    keepPreviousData: true,
  })

  const total = casesQuery.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / Math.max(pagination.pageSize, 1)))

  React.useEffect(() => {
    if (casesQuery.isFetching) return
    setPagination((prev) => {
      const maxIndex = Math.max(pageCount - 1, 0)
      if (prev.pageIndex > maxIndex) {
        return { ...prev, pageIndex: maxIndex }
      }
      return prev
    })
  }, [pageCount, casesQuery.isFetching])

  return {
    rows: casesQuery.data?.cases ?? [],
    total,
    pagination,
    setPagination,
    sorting,
    setSorting,
    isLoading: casesQuery.isLoading,
    isFetching: casesQuery.isFetching,
    pageCount,
    refetch: casesQuery.refetch,
  }
}
