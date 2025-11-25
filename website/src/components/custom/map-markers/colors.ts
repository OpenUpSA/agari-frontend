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

function darken(color: string, amount: number) {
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
  ...BASE_COLORS.map((c) => darken(c, 40)),
  ...BASE_COLORS.map((c) => darken(c, 20)),
  ...BASE_COLORS.map((c) => darken(c, 60)),
].slice(0, 32)

const lineageToColorIndex = new Map<string, number>()
const indexToLineage = new Map<number, string>()

export function getLineageColor(lineage: RegionLineage | string): string {
  const id = typeof lineage === 'string' ? lineage : lineage.id
  if (lineageToColorIndex.has(id)) {
    return LINEAGE_COLORS[lineageToColorIndex.get(id)!]
  }

  // Hash
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  let index = Math.abs(hash) % LINEAGE_COLORS.length

  // Linear probing
  // We want to prioritize the base colors (first 8) before moving to darker shades.
  // The hash gives us a starting point.
  // If that point is taken, we search for the next available slot.
  // However, the simple linear probe (index + 1) might jump into darker shades prematurely
  // if the hash lands us near the end of the base colors.
  
  // Actually, the requirement is "favour our primary colour set before using our darkened ones".
  // This implies we should fill indices 0-7 first, then 8-15, etc.
  // But we also want deterministic assignment based on the lineage ID (hashing).
  
  // If we just fill slots 0-7 first based on arrival order, that's not deterministic across reloads/different data subsets
  // unless we process lineages in a canonical order.
  // But `getLineageColor` is called on demand.
  
  // To keep it deterministic and stateless (mostly), we rely on the hash.
  // But to favor low indices, we can try to map the hash to the lower range first?
  // No, that causes collisions.
  
  // Let's stick to the linear probe but modify the preference order?
  // Or maybe we just accept that "first come first served" is okay IF we persist the mapping?
  // The current implementation persists `lineageToColorIndex` in memory for the session.
  // So as long as we encounter lineages, we assign them slots.
  
  // If we want to fill 0-7 first, we should check if there's a free slot in 0-7.
  // But which slot?
  // If we just pick the first free slot, then color assignment depends on the order we see lineages.
  // Is that acceptable? "cache this lineage -> colour mapping" implies we build it up.
  // If the data load order is consistent, then it's deterministic.
  // Usually data comes from an API and iteration order might be stable.
  
  // Let's try to find a slot in the first block (0-7) that matches the hash?
  // Or just iterate through all slots in a preferred order (0, 1, 2... 31) and pick the first free one?
  // If we do that, then Lineage A will always get Green (0), Lineage B will get Blue (1), etc.
  // This is actually very stable and nice!
  // But we lose the "hash" aspect which tries to distribute them randomly?
  // Actually, random distribution isn't better than sequential filling if we just want distinct colors.
  // Sequential filling ensures we use the best colors first.
  
  // So, let's change the strategy:
  // 1. Check if already assigned.
  // 2. If not, assign the next available slot in the preferred order (0..N).
  // 3. If all slots full, THEN use hashing/modulo to reuse a slot.
  
  // Wait, if we do sequential assignment, then "Omicron" might be Green today, but if "Delta" shows up first tomorrow, Delta gets Green?
  // Yes, that's the downside of "first come first served".
  // The hash approach tries to keep "Omicron" -> "Some specific slot" regardless of who else is there,
  // unless there's a collision.
  
  // If we want BOTH "favor primary colors" AND "deterministic hash", it's tricky.
  // Maybe we can hash into the primary set first?
  // index = hash % 8.
  // If taken, try (index + 1) % 8.
  // If all 8 taken, try hash % 8 + 8 (next set).
  
  // Let's try that:
  // Try to fit in block 0 (indices 0-7).
  // If full/collision, try block 1 (indices 8-15).
  // etc.
  
  const BLOCK_SIZE = 8
  const NUM_BLOCKS = LINEAGE_COLORS.length / BLOCK_SIZE
  
  let assignedIndex = -1
  
  for (let b = 0; b < NUM_BLOCKS; b++) {
    const blockStart = b * BLOCK_SIZE
    // Try to hash into this block
    let blockIndex = Math.abs(hash) % BLOCK_SIZE
    
    // Linear probe within this block
    for (let i = 0; i < BLOCK_SIZE; i++) {
      const candidateIndex = blockStart + ((blockIndex + i) % BLOCK_SIZE)
      if (!indexToLineage.has(candidateIndex)) {
        // Found an empty slot in this preferred block!
        assignedIndex = candidateIndex
        break
      }
      if (indexToLineage.get(candidateIndex) === id) {
        // Should have been caught by lineageToColorIndex check, but just in case
        return LINEAGE_COLORS[candidateIndex]
      }
    }
    if (assignedIndex !== -1) break
  }
  
  // If we found a free slot
  if (assignedIndex !== -1) {
    index = assignedIndex
  } else {
    // All slots full. Fallback to global modulo/hash reuse.
    index = Math.abs(hash) % LINEAGE_COLORS.length
  }

  // We don't need the old linear probe loop because we did our own probing above.

  // If we found a slot or ran out of slots (reuse)
  lineageToColorIndex.set(id, index)
  indexToLineage.set(index, id)

  return LINEAGE_COLORS[index]
}
