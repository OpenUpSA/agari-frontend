export function normalizeTerm(s: string) {
  return s.trim().toLowerCase()
}

export function stringIncludesAny(haystack: string, needles: string[]) {
  const h = normalizeTerm(haystack)
  for (const n of needles) {
    const t = normalizeTerm(n)
    if (!t) continue
    if (h.includes(t)) return true
  }
  return false
}

export function makeTextPredicate<T>(getters: Array<(row: T) => string | number | boolean | null | undefined>, term: string) {
  const t = normalizeTerm(term)
  if (!t) return () => true
  return (row: T) => {
    for (const g of getters) {
      const v = g(row)
      if (v == null) continue
      if (String(v).toLowerCase().includes(t)) return true
    }
    return false
  }
}