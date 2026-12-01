import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import type { PathogenType, PathogenCaseRow } from './types'
import { getCommonColumns, getCommonFilters } from './commonColumns'
import { getCholeraSpecificColumns, getCholeraSpecificFilters, type CholeraCaseRow } from './cholera'
import { getEcoliSpecificColumns, getEcoliSpecificFilters } from './ecoli'
import { getKlebsiellaSpecificColumns, getKlebsiellaSpecificFilters, type KlebsiellaCaseRow } from './klebsiella'
import { getMalariaHumanSpecificColumns, getMalariaHumanSpecificFilters, type MalariaHumanCaseRow } from './malaria-human'
import { getMalariaVectorSpecificColumns, getMalariaVectorSpecificFilters, type MalariaVectorCaseRow } from './malaria-vector'
import { getMpoxSpecificColumns, getMpoxSpecificFilters, type MpoxCaseRow } from './mpox'
import { getSarsCov2SpecificColumns, getSarsCov2SpecificFilters, type SarsCov2CaseRow } from './sarscov2'

interface PathogenConfig<T extends PathogenCaseRow> {
  getColumns: () => ColumnDef<T>[]
  getFilters: () => FilterSpec<T, any>[]
}

const PATHOGEN_REGISTRY: Partial<Record<PathogenType, PathogenConfig<any>>> = {
  cholera: {
    getColumns: getCholeraSpecificColumns,
    getFilters: getCholeraSpecificFilters,
  },
  ecoli: {
    getColumns: getEcoliSpecificColumns,
    getFilters: getEcoliSpecificFilters,
  },
  klebsiella: {
    getColumns: getKlebsiellaSpecificColumns,
    getFilters: getKlebsiellaSpecificFilters,
  },
  mpox: {
    getColumns: getMpoxSpecificColumns,
    getFilters: getMpoxSpecificFilters,
  },
  sarscov2: {
    getColumns: getSarsCov2SpecificColumns,
    getFilters: getSarsCov2SpecificFilters,
  },
  malaria_human: {
    getColumns: getMalariaHumanSpecificColumns,
    getFilters: getMalariaHumanSpecificFilters,
  },
  malaria_vector: {
    getColumns: getMalariaVectorSpecificColumns,
    getFilters: getMalariaVectorSpecificFilters,
  },
}

export function getColumnsForPathogen<T extends PathogenCaseRow>(
  pathogenType: PathogenType
): ColumnDef<T>[] {
  const config = PATHOGEN_REGISTRY[pathogenType]
  
  if (!config) {
    console.warn(`No column configuration found for pathogen type: ${pathogenType}`)
    return getCommonColumns<T>()
  }

  const commonColumns = getCommonColumns<T>()
  const specificColumns = config.getColumns()
  
  const allColumns = [...commonColumns]
  
  specificColumns.forEach(col => {
    if (!allColumns.find(existing => existing.id === col.id)) {
      allColumns.push(col)
    }
  })
  
  return allColumns
}


export function getFiltersForPathogen<T extends PathogenCaseRow>(
  pathogenType: PathogenType
): FilterSpec<T, any>[] {
  const config = PATHOGEN_REGISTRY[pathogenType]
  
  if (!config) {
    console.warn(`No filter configuration found for pathogen type: ${pathogenType}`)
    return getCommonFilters<T>()
  }

  const commonFilters = getCommonFilters<T>()
  const specificFilters = config.getFilters()
  
  const filterMap = new Map<string, FilterSpec<T, any>>()
  
  commonFilters.forEach(filter => {
    filterMap.set(filter.id, filter)
  })
  
  specificFilters.forEach(filter => {
    filterMap.set(filter.id, filter)
  })
  
  const columns = getColumnsForPathogen<T>(pathogenType)
  
  const orderedFilters: FilterSpec<T, any>[] = []
  
  columns.forEach(column => {
    const filter = filterMap.get(column.id)
    if (filter) {
      orderedFilters.push(filter)
      filterMap.delete(column.id)
    }
  })
  
  const remainingFilters = Array.from(filterMap.values())
  
  return [...orderedFilters, ...remainingFilters]
}

export function isPathogenSupported(pathogenType: PathogenType): boolean {
  return pathogenType in PATHOGEN_REGISTRY
}

export function getSupportedPathogens(): PathogenType[] {
  return Object.keys(PATHOGEN_REGISTRY) as PathogenType[]
}
