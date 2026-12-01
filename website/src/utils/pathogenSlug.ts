/**
 * Route slugs for `/pathogen/$pathogenSlug`.
 *
 * The backend `/pathogens/` payload has no `slug` field, so it is derived from
 * the pathogen name. This is the single source of truth shared by the header
 * menu and the dashboard cards, so both always agree with the backend list.
 */

/** Known pathogen names whose slug cannot be derived mechanically from the name. */
const NAME_TO_SLUG: Record<string, string> = {
  'E. coli': 'ecoli',
  'Escherichia coli': 'ecoli',
  'COVID-19': 'covid-19',
  'SARS-CoV-2': 'covid-19',
  'Klebsiella pneumoniae': 'klebsiella',
  'Malaria Human': 'malaria-human',
  'Malaria Vector': 'malaria-vector',
}

const LOWER_NAME_TO_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(NAME_TO_SLUG).map(([name, slug]) => [name.toLowerCase(), slug])
)

export function pathogenSlug(name: string): string {
  const trimmed = (name ?? '').trim()
  const override = LOWER_NAME_TO_SLUG[trimmed.toLowerCase()]
  if (override) return override

  return (
    trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'pathogen'
  )
}
