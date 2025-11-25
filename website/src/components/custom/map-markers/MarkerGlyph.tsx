import * as React from 'react'
import type { RegionCentroid, MarkerMode } from './types'
import { computeMarkerSegments } from './utils'

const PROVINCE_RADIUS = 24//18
const COUNTRY_RADIUS = 24//PROVINCE_RADIUS * 1.1
const CLUSTER_SCALE = 1.1
const COUNTRY_STROKE = '#0f766e'
const PROVINCE_STROKE = '#0e7068'
const COUNTRY_FILL = 'rgba(15,118,110,0.12)'
const PROVINCE_FILL = 'rgba(14,112,104,0.15)'
// const TEXT_RATIO = 0.77
const TEXT_RATIO = 1.1
const HOLE_RATIO = 0.55
const TRANSITION_MS = 220

type MarkerGlyphProps = {
  feature: RegionCentroid
  zoomWeight: number
  holeProgress: number
  onHoverChange?: (f: RegionCentroid | null) => void
  onClick?: (f: RegionCentroid) => void
}

export const MarkerGlyph: React.FC<MarkerGlyphProps> = (props) => {
  const { feature, zoomWeight, holeProgress, onHoverChange, onClick } = props

  if (zoomWeight <= 0) return null

  const isProvince = feature.level === 'province'

  const baseRadius = feature.level === 'country' ? COUNTRY_RADIUS : PROVINCE_RADIUS
  const scale = feature.clusterSize && feature.clusterSize > 1 ? CLUSTER_SCALE : 1
  const rOuter = baseRadius * scale
  const progress = Math.max(0, Math.min(1, holeProgress))
  const rHoleBase = rOuter * HOLE_RATIO
  const chartRadius = rHoleBase + (rOuter - rHoleBase) * progress
  const holeRadius = rHoleBase * progress
  const baseStrokeWidth = 1//(isProvince ? 3 : 2) * scale
  const outlineRadius = chartRadius + baseStrokeWidth / 2// + 1.5
  const showNonLineageOutline = progress <= 0

  const modeCircle: MarkerMode = 'circle'
  const modeDonut: MarkerMode = 'donut'

  const circleSegs = computeMarkerSegments(feature, modeCircle)
  const donutSegs = computeMarkerSegments(feature, modeDonut)
  const lineageOpacity = progress
  const monoOpacity = 1 - progress

  const ringThickness = Math.max(1, chartRadius - holeRadius)
  const rStroke = holeRadius + ringThickness / 2
  const circumference = 2 * Math.PI * (rStroke || 1)

  const formatCount = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
    return n.toString()
  }

  const renderSegments = (segments: typeof circleSegs, opacity: number, keyPrefix: string) => {
    let currentOffset = 0
    return segments.map(seg => {
      const segLength = circumference * seg.fraction
      const dasharray = `${segLength} ${circumference - segLength}`
      const dashoffset = -currentOffset

      currentOffset += segLength

      return (
        <circle
          key={`${keyPrefix}-${seg.index}`}
          cx={0}
          cy={0}
          r={rStroke}
          fill="none"
          stroke={seg.color}
          strokeWidth={ringThickness}
          strokeDasharray={dasharray}
          strokeDashoffset={dashoffset}
          style={{
            opacity: seg.fraction > 0 ? opacity * 0.9 : 0,
            transition: `r ${TRANSITION_MS}ms ease, stroke-width ${TRANSITION_MS}ms ease, opacity ${TRANSITION_MS}ms ease`
          }}
        />
      )
    })
  }

  return (
    <svg
      width={rOuter * 2}
      height={rOuter * 2}
      viewBox={`-${rOuter} -${rOuter} ${rOuter * 2} ${rOuter * 2}`}
      style={{ pointerEvents: 'auto', cursor: 'pointer', overflow: 'visible' }}
      onMouseEnter={() => onHoverChange?.(feature)}
      onMouseLeave={() => onHoverChange?.(null)}
      onClick={() => onClick?.(feature)}
    >
      <circle
        cx={0}
        cy={0}
        r={chartRadius}
        fill={isProvince ? PROVINCE_FILL : COUNTRY_FILL}
        stroke={isProvince ? PROVINCE_STROKE : COUNTRY_STROKE}
        strokeWidth={baseStrokeWidth}
        style={{ opacity: zoomWeight, transition: `r ${TRANSITION_MS}ms ease, stroke-width ${TRANSITION_MS}ms ease, opacity 200ms ease` }}
      />
      {showNonLineageOutline && (
        <circle
          cx={0}
          cy={0}
          r={outlineRadius}
          fill="none"
          stroke="black"
          strokeWidth={2}
          style={{ opacity: zoomWeight, transition: `r ${TRANSITION_MS}ms ease, opacity 200ms ease` }}
        />
      )}
      {renderSegments(circleSegs, monoOpacity, 'mono')}
      {renderSegments(donutSegs, lineageOpacity, 'lineage')}
      {holeRadius > 0 && <circle cx={0} cy={0} r={holeRadius} fill="#ddd" style={{ transition: `r ${TRANSITION_MS}ms ease` }} />}
      <text
        x={0}
        y={0}
        dy="0.35em"
        textAnchor="middle"
        style={{
          // fontSize: chartRadius * TEXT_RATIO,
          fontSize: rHoleBase * TEXT_RATIO,
          fontWeight: 'bold',
          fill: holeRadius > 0 ? 'black' : 'white',
          stroke: holeRadius > 0 ? 'white' : 'black',
          strokeWidth: '3px',
          paintOrder: 'stroke',
          pointerEvents: 'none',
          opacity: zoomWeight > 0.5 ? 1 : 0,
          transition: 'opacity 200ms ease'
        }}
      >
        {formatCount(feature.totalCount)}
      </text>
    </svg>
  )
}
