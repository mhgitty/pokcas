// Removes menu and footer links whose target document is no longer published,
// so moving a page back to draft doesn't leave links that point at the homepage.
// The links return by themselves when the page is published again.

function pruneItems(items: any[] | null | undefined): any[] | null | undefined {
  if (!Array.isArray(items)) return items
  return items.flatMap((item) => {
    if (!item) return []
    const children = pruneItems(item.children)
    const next = 'children' in item ? { ...item, children } : item
    if (!item.targetMissing) return [next]
    // Keep the heading of a sub-menu that still has live links, without its own link.
    return children?.length ? [{ ...next, url: '#' }] : []
  })
}

export function pruneMenus<T>(settings: T): T {
  if (!settings) return settings
  const s = settings as any
  return {
    ...s,
    headerNav: pruneItems(s.headerNav),
    footerColumns: s.footerColumns?.map((c: any) => ({ ...c, items: pruneItems(c.items) })),
    footerBottomNav: pruneItems(s.footerBottomNav),
  }
}
