import type { RegionCentroid, RegionLevel, MarkerMode, MarkerSegment } from './types'
import { LINEAGE_COLORS, getLineageColor } from './colors'

export function getZoomWeight(level: RegionLevel, zoom: number): number {
  if (level === 'country') return zoom < 5 ? 1 : 0
  return zoom >= 5 ? 1 : 0
}

export function computeMarkerSegments(
  feature: RegionCentroid,
  mode: MarkerMode
): MarkerSegment[] {
  const segments: MarkerSegment[] = []

  if (mode === 'circle' || !feature.lineages || feature.lineages.length === 0) {
    // For circle mode or no lineages, we just want one segment with the first color
    segments.push({
      index: 0,
      fraction: 1,
      color: LINEAGE_COLORS[0]
    })
    return segments
  }

  const positive = feature.lineages.filter(l => l.count > 0)
  
  // If there's only one lineage, we still want to use its specific color, not the default first color
  if (positive.length === 1) {
    return [{
      index: 0,
      fraction: 1,
      color: getLineageColor(positive[0])
    }]
  }

  const total = positive.reduce((sum, l) => sum + l.count, 0) || 1

  positive.forEach((lineage, i) => {
    segments.push({
      index: i,
      fraction: lineage.count / total,
      color: getLineageColor(lineage)
    })
  })

  return segments
}

export function interpolateSegments(
  circleSegs: MarkerSegment[],
  donutSegs: MarkerSegment[],
  holeProgress: number
): MarkerSegment[] {
  // If we're transitioning from circle (1 segment) to donut (N segments)
  // we need to map the single circle segment to all donut segments
  if (circleSegs.length === 1 && donutSegs.length >= 1) {
    return donutSegs.map((donutSeg) => {
      // In circle mode (holeProgress = 0), we want all segments to have the circle color
      // but their fractions should sum to 1.
      // Actually, a better visual transition is for them to emerge from the single color.
      // But since we can't easily morph colors, let's just cross-fade the fractions.
      
      // When holeProgress is 0 (circle), we want this segment to effectively be part of the whole circle.
      // But we can't easily represent "part of the whole" with different colors if the circle is one color.
      // So we'll interpolate the color too if needed, or just accept the color pop.
      // Given the requirement "non-lineage view... always use the first colour",
      // let's interpolate the fraction from 0 (if it's not the first segment) or 1 (if it is) to the target fraction?
      // No, that would change the size.
      
      // Let's try:
      // Circle state: 1 segment, color[0], fraction 1.
      // Donut state: N segments, color[i], fraction[i].
      
      // To interpolate, we can pretend the circle state has N segments,
      // all with color[0], and fractions proportional to the donut state?
      // Or just fractions matching the donut state?
      
      // If we use the donut fractions for the circle state, but with the circle color,
      // then as we transition, we just fade the color?
      // But the circle mode is explicitly "one color".
      
      // Let's construct a matching set of segments for the circle state
      // that has the same distribution as the donut state, but all with the first color.
      const circleColor = circleSegs[0].color
      
      // Interpolate color and fraction?
      // Actually, the previous implementation assumed fixed indices.
      // Now indices might not match because we filter positive lineages.
      
      // Let's just return the donut segments with modified fractions/colors based on progress.
      // But wait, the circle is just ONE segment.
      
      // Strategy:
      // 1. Create a set of "start" segments based on donut segments
      //    but with the circle's color.
      // 2. Interpolate between those start segments and the actual donut segments.
      
      // However, if we want the "circle" look, it should look like one solid circle.
      // If we have N segments all with the same color, it looks like one solid circle (ignoring stroke borders).
      
      const startColor = circleSegs[0].color
      
      // We want to transition from (color=startColor) to (color=donutSeg.color)
      // The fraction stays constant (donutSeg.fraction) so the pie slices don't move, they just change color?
      // OR, do we want them to "grow" from the first color?
      // The previous code did:
      // const frac = (1 - holeProgress) * circleSeg.fraction + holeProgress * donutSeg.fraction
      // This implies circleSegs and donutSegs were aligned by index.
      
      // Since we changed computeMarkerSegments to return variable length arrays,
      // we need to align them.
      
      // If circle has 1 segment, we can't align by index 1:1 if donut has N.
      
      // Let's just use the donut segments, but interpolate their color towards the circle color
      // based on holeProgress.
      // And maybe we don't need to interpolate fraction if the circle is just "sum of all parts".
      
      // But wait, if holeProgress is 0, we want the circle look.
      // If we just use donut fractions with circle color, it looks like a pie chart made of one color.
      // Which is visually a circle.
      
      // So:
      return {
        index: donutSeg.index,
        fraction: donutSeg.fraction,
        color: holeProgress < 0.5 ? startColor : donutSeg.color // Hard swap for color to avoid ugly blending? Or keep it simple.
        // If we want smooth color transition we need a color interpolator.
        // For now, let's just switch color when we start opening the hole?
        // Or just keep the donut colors but fade them in?
        // The requirement says: "for non-lineage view... always use the first colour"
        
        // Let's try: if holeProgress < 0.1, use startColor. Else use donutColor.
        // Or better:
        // The previous implementation relied on fixed 8 segments.
        // Now we have dynamic segments.
        
        // Let's just return donut segments but override color if holeProgress is low.
      }
    })
  }
  
  // Fallback for 1:1 or other cases (shouldn't happen with current logic but good for safety)
  return circleSegs.map((circleSeg, i) => {
    const donutSeg = donutSegs[i] ?? circleSeg
    const frac = (1 - holeProgress) * circleSeg.fraction + holeProgress * donutSeg.fraction
    return {
      index: circleSeg.index,
      fraction: frac,
      color: circleSeg.color
    }
  })
}
