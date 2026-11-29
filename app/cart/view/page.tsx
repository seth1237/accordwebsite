import Link from 'next/link'
import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { QuoteCartPanel } from '@/components/quote-cart-panel'
import { QuoteInterestCarousel } from '@/components/quote-interest-carousel'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { pageMetadata } from '@/lib/seo'
import { ROUTES } from '@/lib/routes'
import { productHref } from '@/lib/catalog'
import { getCatalog, getPriceVisibility, listCatalogues } from '@/lib/site-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata({
  title: 'Request a Quote for Medical Equipment',
  description:
    'Request a quote from Accord Medical Supplies for medical equipment, laboratory analysers and hospital furniture in Kenya.',
  path: ROUTES.quote,
})

export default async function CartViewPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; source?: string }>
}) {
  const { product = '', source = '' } = await searchParams
  const [catalog, showPrices, catalogues] = await Promise.all([
    getCatalog(),
    getPriceVisibility(),
    listCatalogues().catch(() => []),
  ])
  const fromBlog = catalog.products.find((item) => item.slug === product)

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="shell section">
        <Breadcrumbs items={[HOME_CRUMB, { name: 'Request a quote', path: ROUTES.quote }]} />
        <span className="kicker">Quote cart</span>
        <h1 className="page-title">Request a <em>quote.</em></h1>
        <p className="hero-lede">
          Add products from the catalogue, then send one request for everything you need.
          {fromBlog ? (
            <>
              {' '}You opened this quote from the blog{source ? ` (${source})` : ''} about {fromBlog.name}.{' '}
              <Link href={productHref(fromBlog)}>View the product</Link>.
            </>
          ) : source ? ` Source: ${source}.` : ''}
        </p>
        <div className="catalog-body">
          <QuoteCartPanel products={catalog.products} seedSlug={product} source={source} />
        </div>
      </section>
      <QuoteInterestCarousel products={catalog.products} showPrices={showPrices} catalogues={catalogues} />
      <SiteFooter />
    </main>
  )
}
