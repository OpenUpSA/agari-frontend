export type RegionLevel = 'country' | 'province'

export type RegionLineage = {
  id: string
  label: string
  count: number
  kind?: 'lineage' | 'mutation'
}

export type RegionCentroid = {
  id: string
  name: string
  level: RegionLevel
  regionName?: string
  countryName?: string
  provinceName?: string
  clusterSize?: number
  longitude: number
  latitude: number
  totalCount: number
  lineages?: RegionLineage[]
}

export type MarkerSegment = {
  index: number
  fraction: number
  color: string
}

export type MarkerMode = 'circle' | 'donut'
