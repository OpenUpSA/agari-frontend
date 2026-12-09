// Shared helpers for normalizing geo labels coming from the platform so they
// align with our provinces tree.
export const normalizeLabel = (value: string): string =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\s]+/g, ' ')
    .trim()
    .toLowerCase()

export const COUNTRY_ALIASES: Record<string, string> = {
  'cape verde': 'Cabo Verde',
  'cabo verde': 'Cabo Verde',
  'sao tome': 'Sao Tome and Principe',
  'sao tome and principe': 'Sao Tome and Principe',
  'democratic republic of congo': 'Democratic Republic of the Congo',
  'democratic republic of the congo': 'Democratic Republic of the Congo',
  'democratic_republic_of_congo': 'Democratic Republic of the Congo',
  "cote d'ivoire": "Cote d'Ivoire",
  'cote divoire': "Cote d'Ivoire",
  'cote d ivoire': "Cote d'Ivoire",
  'guinea bissau': 'Guinea-Bissau',
  'south africa': 'South Africa',
  'south_africa': 'South Africa',
}

export const normalizeCountryKey = (value: string): string => {
  const normalized = normalizeLabel(value)
  const alias = COUNTRY_ALIASES[normalized]
  return normalizeLabel(alias ?? value)
}

export const normalizeProvinceKey = (value: string): string => normalizeLabel(value)
