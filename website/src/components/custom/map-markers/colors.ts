import type { RegionLineage } from './types'

const BASE_COLORS: string[] = [
  '#2ca02c',
  '#ff7f0f',
  '#F5DC4C',
  '#FF3F43',
  '#1e78b4',
  // '#1f77b4',
  // '#ff7f0e',
  // '#d62728',
  // '#9467bd',
  // '#8c564b',
  // '#e377c2',
  // '#7f7f7f'
]

const darken = (color: string, amount: number) => {
  const num = parseInt(color.slice(1), 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  const factor = 1 - amount / 100

  const newR = Math.max(0, Math.floor(r * factor))
  const newG = Math.max(0, Math.floor(g * factor))
  const newB = Math.max(0, Math.floor(b * factor))

  return `#${((newR << 16) | (newG << 8) | newB).toString(16).padStart(6, '0')}`
}

export const LINEAGE_COLORS: string[] = [
  ...BASE_COLORS,
  ...BASE_COLORS.map(c => darken(c, 40)),
  ...BASE_COLORS.map(c => darken(c, 20)),
  ...BASE_COLORS.map(c => darken(c, 60))
].slice(0, 32)

const lineageToColorIndex = new Map<string, number>()
const indexToLineage = new Map<number, string>()

export const getLineageColor = (lineage: RegionLineage | string): string => {
  const id = typeof lineage === 'string' ? lineage : lineage.id
  const existing = lineageToColorIndex.get(id)
  if (existing !== undefined) return LINEAGE_COLORS[existing]

  let hash = 0
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash)

  const BLOCK_SIZE = 8
  const NUM_BLOCKS = Math.floor(LINEAGE_COLORS.length / BLOCK_SIZE)

  let assignedIndex = -1

  for (let b = 0; b < NUM_BLOCKS; b++) {
    const blockStart = b * BLOCK_SIZE
    let blockIndex = Math.abs(hash) % BLOCK_SIZE
    for (let i = 0; i < BLOCK_SIZE; i++) {
      const candidateIndex = blockStart + ((blockIndex + i) % BLOCK_SIZE)
      if (!indexToLineage.has(candidateIndex)) {
        assignedIndex = candidateIndex
        break
      }
      if (indexToLineage.get(candidateIndex) === id) return LINEAGE_COLORS[candidateIndex]
    }
    if (assignedIndex !== -1) break
  }

  const index = assignedIndex !== -1 ? assignedIndex : Math.abs(hash) % LINEAGE_COLORS.length

  lineageToColorIndex.set(id, index)
  indexToLineage.set(index, id)

  return LINEAGE_COLORS[index]
}
