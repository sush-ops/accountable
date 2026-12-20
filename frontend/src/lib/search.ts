export function matchesSearch(item: Record<string, unknown>, query: string): boolean {
  if (!query.trim()) return true
  const q = query.toLowerCase()
  for (const val of Object.values(item)) {
    if (val === null || val === undefined) continue
    if (String(val).toLowerCase().includes(q)) return true
  }
  return false
}

export function filterBySearch<T>(
  items: T[],
  query: string,
): T[] {
  if (!query.trim()) return items
  return items.filter(item => matchesSearch(item as Record<string, unknown>, query))
}
