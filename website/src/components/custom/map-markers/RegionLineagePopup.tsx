import * as React from 'react'
import type { RegionCentroid } from './types'
import { getLineageColor } from './colors'

type RegionLineagePopupProps = {
  feature: RegionCentroid
}

export const RegionLineagePopup: React.FC<RegionLineagePopupProps> = ({ feature }) => {
  const lineages = feature.lineages?.filter(l => l.count > 0) ?? []
  if (lineages.length === 0) return null

  return (
    <div style={{ minWidth: 180, backgroundColor: 'var(--white)' }}>
      <div style={{ fontWeight: 600, marginBottom: 4, color: 'black' }}>
        {feature.name}
        {feature.level === 'province' && feature.countryName && `, ${feature.countryName}`}
      </div>
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8, color: 'black' }}>
        {feature.level === 'country' ? 'Country' : 'Province'} • Total: {feature.totalCount}
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4 }}>
        {lineages.map((lin) => {
          const color = getLineageColor(lin)
          return (
            <li key={lin.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'black' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: color
                  }}
                />
                {lin.label}
              </span>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{lin.count}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
