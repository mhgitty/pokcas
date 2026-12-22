// Finds every strong reference to `targetId` inside a document and returns the
// patch that makes it weak. Sanity refuses to unpublish a document while strong
// references to it exist; weak ones are kept and resolve again once it's republished.
export function weakenPatch(doc: any, targetId: string): Record<string, true> {
  const set: Record<string, true> = {}
  const walk = (value: any, path: string) => {
    if (Array.isArray(value)) {
      value.forEach((v, i) => walk(v, `${path}[${v?._key ? `_key=="${v._key}"` : i}]`))
    } else if (value && typeof value === 'object') {
      if (value._ref === targetId && !value._weak) set[`${path}._weak`] = true
      for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k)
    }
  }
  walk(doc, '')
  return set
}
