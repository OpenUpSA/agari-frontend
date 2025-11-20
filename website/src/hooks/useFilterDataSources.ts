import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { projectService } from '@/services/projectService'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'

interface FilterScope {
  projectId?: string
  pathogenId?: string
  pathogenType?: string
  submissionId?: string
  publishedOnly?: boolean
}

export function useFilterDataSources<T>(
  specs: FilterSpec<T, any>[],
  scope: FilterScope,
  enabled = true
) {
  const aggregationFields = React.useMemo(
    () =>
      specs
        .filter((spec) => spec.optionSource?.type === 'aggregation')
        .map((spec) => ({
          id: spec.id,
          field: spec.optionSource!.field,
          size: spec.optionSource!.size,
          keyword: spec.optionSource!.keyword,
        })),
    [specs]
  )

  const boundsFields = React.useMemo(
    () =>
      specs
        .filter((spec) => spec.boundsSource?.type === 'stats')
        .map((spec) => ({
          id: spec.id,
          field: spec.boundsSource!.field,
        })),
    [specs]
  )

  const hasScope = !!scope.projectId || !!scope.pathogenId || !!scope.submissionId
  const baseEnabled = enabled && hasScope

  const optionsQuery = useQuery({
    queryKey: [
      'filter-options',
      scope.projectId,
      scope.pathogenId,
      scope.pathogenType,
      scope.submissionId,
      aggregationFields,
    ],
    enabled: baseEnabled && aggregationFields.length > 0,
    queryFn: () =>
      projectService.aggregateCaseFieldValuesBatch({
        projectId: scope.projectId,
        pathogenId: scope.pathogenId,
        pathogenType: scope.pathogenType,
        submissionId: scope.submissionId,
        publishedOnly: scope.publishedOnly,
        fields: aggregationFields,
      }),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const boundsQuery = useQuery({
    queryKey: [
      'filter-bounds',
      scope.projectId,
      scope.pathogenId,
      scope.pathogenType,
      scope.submissionId,
      boundsFields,
    ],
    enabled: baseEnabled && boundsFields.length > 0,
    queryFn: () =>
      projectService.aggregateCaseFieldBounds({
        projectId: scope.projectId,
        pathogenId: scope.pathogenId,
        pathogenType: scope.pathogenType,
        submissionId: scope.submissionId,
        publishedOnly: scope.publishedOnly,
        fields: boundsFields,
      }),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  return {
    optionsById: optionsQuery.data ?? {},
    boundsById: boundsQuery.data ?? {},
    isLoading: optionsQuery.isLoading || boundsQuery.isLoading,
    refetch: () => {
      optionsQuery.refetch()
      boundsQuery.refetch()
    },
  }
}
