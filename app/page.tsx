import Link from 'next/link'
import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { HashRedirect } from '@/components/hash-redirect'
import { HomeCategoryMenu } from '@/components/home-category-menu'
import { HomeHero } from '@/components/home-hero'
import { OfferBanner } from '@/components/offer-banner'
import { ProductCard } from '@/components/product-card'
import { ShopShell } from '@/components/shop-shell'
import { buildNavCategories, homepageProducts, type CatalogProduct } from '@/lib/catalog'
import { ROUTES } from '@/lib/routes'
import { DEFAULT_DESCRIPTION, pageMetadata } from '@/lib/seo'
import { getCatalog, getPriceVisibility } from '@/lib/site-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata({
  title: 'Accord Medical Supplies Ltd | Medical Equipment Supplier in Kenya',
  description: DEFAULT_DESCRIPTION,
  path: ROUTES.home,
  absoluteTitle: true,
})

function pickHeroProduct(candidates: CatalogProduct[]) {
  const rank = (name: string) => {
    const n = name.toLowerCase()
    if (n.includes('patient monitor') && !n.includes('fetal')) return 0
    if (n.includes('c - arm') || n.includes('c-arm')) return 1
    if (n.includes('ventilator')) return 2
    if (n.includes('hematology')) return 3
    return 99
  }
  return [...candidates].sort((a, b) => rank(a.name) - rank(b.name))[0]
}

export default async function Page() {
  const [catalog, showPrices] = await Promise.all([getCatalog(), getPriceVisibility()])
  const onOffer = catalog.products.filter((product) => product.onOffer)
  const others = catalog.products.filter((product) => !product.onOffer)
  const featured = homepageProducts(others, onOffer.length ? 12 : Math.max(0, 12 - onOffer.length))
  const heroProduct = pickHeroProduct(catalog.products)

  return (
    <main className="min-h-screen">
      <HashRedirect />
      <SiteHeader />
      <OfferBanner />
      <ShopShell>
        <HomeHero product={heroProduct} />
        <HomeCategoryMenu categories={buildNavCategories(catalog)} />
        {onOffer.length > 0 && (
          <section id="offers" className="catalog-section">
            <div className="section-heading">
              <div>
                <span className="kicker">On offer</span>
                <h2>Priced deals this week</h2>
              </div>
              <Link href="/offers" className="text-link">All offers</Link>
            </div>
            <div className="product-grid">
              {onOffer.map((product) => (
                <ProductCard key={product.id} product={product} showPrice={showPrices} variant="home" />
              ))}
            </div>
          </section>
        )}
        <section id="products" className="catalog-section">
          <div className="section-heading">
            <div>
              {onOffer.length > 0 ? (
                <h2>Other products</h2>
              ) : (
                <>
                  <span className="kicker">Featured equipment</span>
                  <h2>Selected products</h2>
                </>
              )}
            </div>
            <Link href="/products" className="text-link">View all products</Link>
          </div>
          <div className="product-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} showPrice={showPrices} variant="home" />
            ))}
          </div>
          {featured.length === 0 && onOffer.length === 0 && (
            <p className="empty-state">The shop catalogue is unavailable right now. Please refresh in a moment.</p>
          )}
        </section>
        <p className="home-brand-note">
          Accord Medical Supplies Ltd supplies hospital equipment in Kenya — we are not Accord Healthcare.{' '}
          <Link href={ROUTES.about}>About</Link>
          {' · '}
          <Link href={ROUTES.jobs}>Careers</Link>
          {' · '}
          <Link href={ROUTES.contact}>Contact</Link>
        </p>
      </ShopShell>
      <SiteFooter />
    </main>
  )
}
