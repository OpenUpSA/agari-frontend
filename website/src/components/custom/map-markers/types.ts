export type RegionLevel = 'country' | 'province'

export type RegionFacetValue = {
  id: string
  label: string
  count: number
  kind?: 'value' | 'mutation'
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
  values?: RegionFacetValue[]
}

export type MarkerSegment = {
  index: number
  fraction: number
  color: string
}

export type MarkerMode = 'circle' | 'donut'
