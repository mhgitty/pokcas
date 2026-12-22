import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { HeroSection } from '@/components/HeroSection'
import { ComparisonTable } from '@/components/ComparisonTable'
import { AuthorBio } from '@/components/AuthorBio'
import { PortableTextRenderer } from '@/components/PortableTextRenderer'
import { TableOfContents } from '@/components/TableOfContents'
import { JsonLd } from '@/components/JsonLd'
import { HreflangLinks } from '@/components/HreflangLinks'
import { MobileToc } from '@/components/MobileToc'
import { getPageBySlug, getSiteSettings } from '@/lib/sanity'
import { replaceDateVars } from '@/lib/dateVars'
import type { Metadata } from 'next'
import { heroButtonsFor } from '@/lib/heroButtons'
import { finalizeMeta, pageOgImages } from '@/lib/og'

export const revalidate = 3600

const BASE = 'https://pokcas.com'
const CANONICAL = `${BASE}/betting-sider/`

async function buildMetadata(): Promise<Metadata> {
  const page = await getPageBySlug('betting-sider').catch(() => null)
  const title = replaceDateVars(page?.metaTitle || page?.title || 'Best Casino Reviews')
  const description = replaceDateVars(page?.metaDescription || page?.intro || 'Compare the best online casinos.')
  return { title, description, alternates: { canonical: CANONICAL }, openGraph: { images: pageOgImages(page) } }
}

export default async function BettingSiderPage() {
  const [page, settings] = await Promise.all([
    getPageBySlug('betting-sider').catch(() => null),
    getSiteSettings().catch(() => null),
  ])
  const author = (page as any)?.author ?? settings?.defaultAuthor ?? null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
          { '@type': 'ListItem', position: 2, name: page?.title || 'Casino Reviews', item: CANONICAL },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${CANONICAL}#webpage`,
        url: CANONICAL,
        name: page?.title || 'Casino Reviews',
        description: page?.intro || '',
        inLanguage: 'en-GB',
        publisher: { '@type': 'Organization', name: 'Pokcas', url: BASE },
      },
    ],
  }

  if (!page) {
    return (
      <>
        <Navbar />
        <HeroSection
        buttons={heroButtonsFor(page)}
        title="Casino Reviews"
        intro="Overview of all casino reviews."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Casino Reviews' }]}
      />
        {author && (
          <div className="section" style={{ paddingTop: '0' }}>
            <AuthorBio author={author} compact />
          </div>
        )}
        <Footer />
      </>
    )
  }

  return (
    <>
      <JsonLd data={jsonLd} />
      <HreflangLinks docId={(page as any)?._id} />
      <Navbar />
      <HeroSection
        title={page.title}
        image={(page as any)?.featuredImage}
        intro={page.intro}
        author={author}
        updatedAt={(page as any).lastUpdated ?? null}
        factChecker={(page as any).factChecker ?? null}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: page.title }]}
      />

      {page.showComparisonTable && page.comparisonTable && (
        <div className="section" style={{ paddingBottom: page.body ? '0' : undefined }}>
          {page.comparisonTableTitle && (
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px, 2.5vw, 28px)', fontWeight: 700, color: 'var(--text)', marginBottom: '20px' }}>
              {page.comparisonTableTitle}
            </h2>
          )}
          <ComparisonTable data={page.comparisonTable} />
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

      <Footer />
    </>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return finalizeMeta(await buildMetadata())
}
