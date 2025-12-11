import * as React from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import type { RegionCentroid } from './types'
import { getZoomWeight } from './utils'
import { MarkerGlyph } from './MarkerGlyph'

type MarkerSvgOverlayProps = {
  features: RegionCentroid[]
  holeProgress: number 
  onHoverFeatureChange?: (f: RegionCentroid | null) => void
  onClickFeature?: (f: RegionCentroid) => void
}

const COUNTRY_CLUSTER_PX = 48
const PROVINCE_CLUSTER_PX = 32

export const MarkerSvgOverlay: React.FC<MarkerSvgOverlayProps> = (props) => {
  const { features, holeProgress, onHoverFeatureChange, onClickFeature } = props

  const { current: map } = useMap()
  const [mapZoom, setMapZoom] = React.useState(() => map?.getZoom?.() ?? 0)
  const [viewNonce, setViewNonce] = React.useState(0)

  const visibleFeatures = React.useMemo(() => {
    if (!map) return []
    const bounds = map.getBounds()

    return features.filter(f => {
      if (f.totalCount <= 0) return false
      if (!bounds.contains([f.longitude, f.latitude])) return false
      return true
    }).map(f => {
      const zoomWeight = getZoomWeight(f.level, mapZoom)
      return { feature: f, zoomWeight }
    }).filter(p => p.zoomWeight > 0.01)
  }, [features, map, mapZoom, viewNonce])

  const clusteredFeatures = React.useMemo(() => {
    if (!map) return visibleFeatures

    const combineValues = (items: typeof visibleFeatures) => {
      const totals = new Map<string, { id: string, label: string, count: number, kind?: 'value' | 'mutation' }>()
      items.forEach(({ feature }) => {
        feature.values
          ?.filter(l => l.count > 0)
          .forEach(l => {
            const existing = totals.get(l.id)
            totals.set(l.id, { id: l.id, label: l.label, kind: l.kind, count: (existing?.count ?? 0) + l.count })
          })
      })
      return Array.from(totals.values()).sort((a, b) => b.count - a.count)
    }

    const clusterLevel = (items: typeof visibleFeatures, thresholdPx: number, label: string) => {
      const used = new Set<number>()
      const clustered: typeof visibleFeatures = []
      items.forEach((entry, idx) => {
        if (used.has(idx)) return
        const origin = map.project([entry.feature.longitude, entry.feature.latitude])
        const members = [entry]
        used.add(idx)
        items.forEach((other, jdx) => {
          if (idx === jdx || used.has(jdx)) return
          const point = map.project([other.feature.longitude, other.feature.latitude])
          const dist = Math.hypot(origin.x - point.x, origin.y - point.y)
          if (dist <= thresholdPx) {
            used.add(jdx)
            members.push(other)
          }
        })
        if (members.length === 1) {
          clustered.push(entry)
          return
        }
        const regions = new Set(members.map(m => m.feature.regionName).filter(Boolean) as string[])
        const countries = new Set(members.map(m => m.feature.countryName).filter(Boolean) as string[])
        const total = members.reduce((sum, m) => sum + m.feature.totalCount, 0)
        const centroid = members.reduce(
          (acc, m) => {
            const weight = m.feature.totalCount || 1
            return { lng: acc.lng + m.feature.longitude * weight, lat: acc.lat + m.feature.latitude * weight, weight: acc.weight + weight }
          },
          { lng: 0, lat: 0, weight: 0 }
        )
        clustered.push({
          feature: {
            id: `cluster-${members.map(m => m.feature.id).join('|')}`,
            name: `${members.length} ${label === 'country' ? 'countries' : label + 's'}`,
            level: entry.feature.level,
            clusterSize: members.length,
            regionName: regions.size === 1 ? Array.from(regions)[0] : undefined,
            countryName: countries.size === 1 ? Array.from(countries)[0] : undefined,
            longitude: centroid.lng / (centroid.weight || members.length),
            latitude: centroid.lat / (centroid.weight || members.length),
            totalCount: total,
            values: combineValues(members)
          },
          zoomWeight: entry.zoomWeight
        })
      })
      return clustered
    }

    const countries = visibleFeatures.filter(p => p.feature.level === 'country')
    const provinces = visibleFeatures.filter(p => p.feature.level === 'province')
    return [
      ...clusterLevel(countries, COUNTRY_CLUSTER_PX, 'country'),
      ...clusterLevel(provinces, PROVINCE_CLUSTER_PX, 'province')
    ]
  }, [map, visibleFeatures])

  React.useEffect(() => {
    if (!map) return
    setMapZoom(map.getZoom())
    let timer: ReturnType<typeof setTimeout> | null = null
    const onMove = () => {
      setMapZoom(map.getZoom())
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => setViewNonce(n => n + 1), 120)
    }
    const onMoveEnd = () => {
      setMapZoom(map.getZoom())
      if (timer) clearTimeout(timer)
      setViewNonce(n => n + 1)
    }
    map.on('move', onMove)
    map.on('moveend', onMoveEnd)
    return () => {
      map.off('move', onMove)
      map.off('moveend', onMoveEnd)
      if (timer) clearTimeout(timer)
    }
  }, [map])

  if (!map) return null

  return (
    <>{clusteredFeatures.map(p => (
      <Marker key={p.feature.id} longitude={p.feature.longitude} latitude={p.feature.latitude} anchor="center">
        <div style={{ width: '100%', height: '100%' }}>
          <MarkerGlyph feature={p.feature} zoomWeight={p.zoomWeight} holeProgress={holeProgress} onHoverChange={onHoverFeatureChange} onClick={onClickFeature} />
        </div>
      </Marker>
    ))}</>
  )
}
