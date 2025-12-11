import type { RegionCentroid, RegionLevel, MarkerMode, MarkerSegment } from './types'
import { FACET_COLORS, getFacetColor } from './colors'

export const getZoomWeight = (level: RegionLevel, zoom: number): number => {
  if (level === 'country') return zoom < 5 ? 1 : 0
  return zoom >= 5 ? 1 : 0
}

export const computeMarkerSegments = (feature: RegionCentroid, mode: MarkerMode): MarkerSegment[] => {
  const segments: MarkerSegment[] = []
  if (mode === 'circle' || !feature.values || feature.values.length === 0) {
    segments.push({ index: 0, fraction: 1, color: FACET_COLORS[0] })
    return segments
  }
  const positive = feature.values.filter(l => l.count > 0)
  if (positive.length === 1) return [{ index: 0, fraction: 1, color: getFacetColor(positive[0]) }]
  const total = positive.reduce((sum, l) => sum + l.count, 0) || 1
  positive.forEach((value, i) =>
    segments.push({ index: i, fraction: value.count / total, color: getFacetColor(value) })
  )
  return segments
}

export const interpolateSegments = (circleSegs: MarkerSegment[], donutSegs: MarkerSegment[], holeProgress: number): MarkerSegment[] => {
  if (circleSegs.length === 1 && donutSegs.length >= 1) {
    const startColor = circleSegs[0].color
    // For circle state we treat the donut slices as having the circle color; transition switches to donut colors based on threshold
    return donutSegs.map(donutSeg => ({
      index: donutSeg.index,
      fraction: donutSeg.fraction,
      color: holeProgress < 0.1 ? startColor : donutSeg.color
    }))
  }
  return circleSegs.map((circleSeg, i) => {
    const donutSeg = donutSegs[i] ?? circleSeg
    const fraction = (1 - holeProgress) * circleSeg.fraction + holeProgress * donutSeg.fraction
    return { index: circleSeg.index, fraction, color: circleSeg.color }
  })
}
