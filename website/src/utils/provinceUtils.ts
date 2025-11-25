import africaTree from '@/constants/provinces'

type ProvinceNode = {
  name: string
  type: 'continent' | 'subregion' | 'country' | 'province'
  children?: ProvinceNode[]
}

const collectCountries = (node: ProvinceNode, results: Set<string>) => {
  if (node.type === 'country' && node.name) {
    results.add(node.name)
  }
  node.children?.forEach((child) => collectCountries(child, results))
}

/**
 * Returns all African country names from the generated provinces tree.
 * Includes "Africa" as the first entry for UI filters.
 */
export const getAfricanCountries = (): string[] => {
  const countries = new Set<string>()
  collectCountries(africaTree as ProvinceNode, countries)
  const sorted = Array.from(countries).sort((a, b) => a.localeCompare(b))
  return ['Africa', ...sorted]
}
