import { HeroSection } from '@/components/HeroSection'
import { HreflangHead } from '@/components/HreflangHead'
import { PortableTextRenderer } from '@/components/PortableTextRenderer'
import { TableOfContents } from '@/components/TableOfContents'
import { MobileToc } from '@/components/MobileToc'
import { AuthorBio } from '@/components/AuthorBio'
import { JsonLd } from '@/components/JsonLd'
import { ComparisonTable } from '@/components/ComparisonTable'
import { getPageByPathAu, getSiteSettings, getHreflangScript } from '@/lib/sanity'
import { replaceDateVars } from '@/lib/dateVars'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { RelatedPages } from '@/components/RelatedPages'
import { heroButtonsFor } from '@/lib/heroButtons'
import { finalizeMeta, pageOgImages } from '@/lib/og'

export const revalidate = 3600

const BASE = 'https://pokcas.com'
const CANONICAL = `${BASE}/au/online-casino/bonus/`

async function buildMetadata(): Promise<Metadata> {
  const page = await getPageByPathAu(['online-casino', 'bonus']).catch(() => null)
  if (!page) return {}
  const title = replaceDateVars(page.metaTitle || page.title)
  const description = replaceDateVars(page.metaDescription || page.intro || '')
  const ogImg = (page as any).ogImage?.url ? (page as any).ogImage : (page as any).featuredImage
  return {
    title,
    description,
    alternates: { canonical: CANONICAL },
    openGraph: {
      title, description, url: CANONICAL, type: 'article',
      images: ogImg?.url ? [{ url: ogImg.url }] : [{ url: `${BASE}/og.png` }],
    },
  }
}

export default async function AuBonusPage() {
  const [page, settings] = await Promise.all([
    getPageByPathAu(['online-casino', 'bonus']).catch(() => null),
    getSiteSettings().catch(() => null),
  ])
  if (!page) notFound()

  const hreflangScript = await getHreflangScript((page as any)._id).catch(() => null)
  const hideAuthor = (page as any).hideAuthor ?? false
  const author = hideAuthor ? null : ((page as any).author ?? settings?.defaultAuthor ?? null)
  const factChecker = hideAuthor ? null : ((page as any).factChecker ?? null)

  const breadcrumbs = [
    { label: 'Home',          href: '/au/' },
    { label: 'Online casino', href: '/au/online-casino/' },
    { label: 'Bonus' },
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((c, i) => ({
          '@type': 'ListItem', position: i + 1, name: c.label,
          ...(c.href ? { item: `${BASE}${c.href}` } : {}),
        })),
      },
      {
        '@type': 'WebPage',
        '@id': `${CANONICAL}#webpage`,
        url: CANONICAL,
        name: replaceDateVars(page.title),
        inLanguage: 'en-AU',
        publisher: { '@type': 'Organization', name: 'Pokcas', url: BASE },
      },
    ],
  }

  return (
    <>
      <HreflangHead script={hreflangScript} />
      <JsonLd data={jsonLd} />
      <HeroSection
        buttons={heroButtonsFor(page)}
        title={page.title}
        image={(page as any)?.featuredImage}
        intro={(page as any).intro ?? undefined}
        author={author}
        factChecker={factChecker}
        updatedAt={(page as any).lastUpdated ?? null}
        breadcrumbs={breadcrumbs}
      />
      {(page as any).showComparisonTable && (page as any).comparisonTable && (
        <div className="section" style={{ paddingBottom: page.body ? '0' : undefined }}>
          {(page as any).comparisonTableTitle && (
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px, 2.5vw, 28px)', fontWeight: 700, color: 'var(--text)', marginBottom: '20px' }}>
              {replaceDateVars((page as any).comparisonTableTitle)}
            </h2>
          )}
          <ComparisonTable data={(page as any).comparisonTable} />
        </div>
      )}
      {page.body && (
        <div className="article-layout">
          <article className="article-content">
            <MobileToc body={page.body} />
            <PortableTextRenderer value={page.body} />
          </article>
          <aside className="toc-sidebar">
            <TableOfContents body={page.body} />
          </aside>
        </div>
      )}
      {author && (
        <div className="section" style={{ paddingTop: '0' }}>
          <AuthorBio author={author} compact />
        </div>
      )}
      <RelatedPages docId={page?._id} />

    </>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return finalizeMeta(await buildMetadata())
}
