import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { QuoteForm } from '@/components/quote-form'
import { ProductGallery } from '@/components/product-gallery'
import { TrackProductClick } from '@/components/track-product-click'
import { RelatedProducts } from '@/components/related-products'
import { JsonLd } from '@/components/json-ld'
import { Breadcrumbs } from '@/components/breadcrumbs'
import { displayPrice, productHref, sanitizeHtml, stripHtml } from '@/lib/catalog'
import { legacyProductPath } from '@/lib/legacy-urls'
import { catalogueDownloadHref } from '@/lib/content'
import {
  pageMetadata,
  productBreadcrumbItems,
  productMetaDescription,
  productPageJsonLd,
  productSeoTitle,
  productSnippetSeo,
} from '@/lib/seo'
import { seoKeywordsList } from '@/lib/seo-fields'
import { getCatalogProduct, getPriceVisibility, getRelatedProducts, listCatalogues } from '@/lib/site-data'
import { COMPANY } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const product = await getCatalogProduct(slug)
  if (!product) return { title: COMPANY.name, robots: { index: false, follow: true } }
  const image = product.image || COMPANY.logo
  const description = productMetaDescription(product)
  const seoTitle = productSeoTitle(product)
  return pageMetadata({
    title: seoTitle.title,
    description,
    path: productHref(product),
    image,
    keywords: seoKeywordsList(product.seo?.seoKeywords || product.seo?.focusKeyword || ''),
    absoluteTitle: seoTitle.absolute,
  })
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getCatalogProduct(slug)
  const alias = legacyProductPath(slug)
  if (!product && alias) redirect(alias)
  if (!product) notFound()
  if (product.slug && product.slug !== decodeURIComponent(slug)) {
    redirect(productHref(product))
  }
  const [showPrices, related, catalogues] = await Promise.all([
    getPriceVisibility(),
    getRelatedProducts(product, 10),
    listCatalogues().catch(() => []),
  ])
  const catalogueHref = catalogueDownloadHref(product, catalogues)
  const revealPrice = showPrices && (!product.onOffer || product.offerShowPrice !== false)
  const priceLabel = displayPrice(product, revealPrice)
  const crumbs = productBreadcrumbItems(product)
  const description = stripHtml(product.description)
  const detailsHtml = sanitizeHtml(product.details)
  const detailsText = stripHtml(detailsHtml)
  const snippet = productSnippetSeo(product)
  const showDescription = Boolean(description && description !== detailsText && description !== snippet?.lede)
  const showDetails = Boolean(detailsText)

  return (
    <main className="min-h-screen">
      <JsonLd data={productPageJsonLd(product, revealPrice)} />
      <TrackProductClick
        productId={product.id}
        productName={product.name}
        categoryId={product.categoryId}
        categoryName={product.categoryName}
        offerId={product.offerId}
      />
      <SiteHeader />
      <section className="section product-page">
        <div className="shell">
          <Breadcrumbs items={crumbs} includeJsonLd={false} />
          <div className="product-stage">
            <div className="product-detail-grid">
              <ProductGallery product={product} />
              <div className="product-summary">
                <h1 className="product-detail-title">{snippet?.h1 || product.name}</h1>
                <div className="product-meta-row">
                  {product.productType && <span className="product-chip">{product.productType}</span>}
                  {product.manufacturer && <span className="product-brand">Brand: {product.manufacturer}</span>}
                </div>
                {product.distributedFor && <p className="product-distributed">Distributed for: {product.distributedFor}</p>}
                {product.onOffer && (
                  <p className="offer-flag">
                    {product.offerSlug ? <Link href={`/offers/${product.offerSlug}`}>{product.offerLabel || 'On offer'}</Link> : (product.offerLabel || 'On offer')}
                  </p>
                )}
                <p className={priceLabel === 'Request a quote' ? 'detail-price quote-note' : 'detail-price'}>
                  {priceLabel === 'Request a quote' ? 'Available on request' : priceLabel}
                </p>
                {revealPrice && product.onOffer && product.compareAt && product.compareAt > product.price ? (
                  <p className="offer-was">Was {displayPrice({ price: product.compareAt }, true)}</p>
                ) : null}
                <QuoteForm product={product} catalogueHref={catalogueHref} />
                <div className="product-tabs" id="details">
                  {snippet?.lede ? <p className="product-lede">{snippet.lede}</p> : null}
                  {snippet?.related?.length ? (
                    <p className="product-related-links">
                      {snippet.related.map((item, index) => (
                        <span key={item.href}>
                          {index > 0 ? ' · ' : null}
                          <Link href={item.href}>{item.label}</Link>
                        </span>
                      ))}
                    </p>
                  ) : null}
                  {showDescription ? (
                    <>
                      <h2 className="product-copy-title">Description</h2>
                      <p className="product-lede">{description}</p>
                    </>
                  ) : null}
                  {showDetails ? (
                    <>
                      <div className="product-tablist" role="tablist">
                        <span className="active">Details</span>
                      </div>
                      <div className="product-specs" dangerouslySetInnerHTML={{ __html: detailsHtml }} />
                    </>
                  ) : null}
                  {!snippet?.lede && !showDescription && !showDetails ? (
                    <>
                      <h2 className="sr-only">About this equipment</h2>
                      <p>
                        {product.name}
                        {product.categoryName ? ` is listed under ${product.categoryName}` : ''} at {COMPANY.name}.
                        Request a quote for pricing, installation and availability in Kenya.
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <RelatedProducts
          products={related}
          showPrices={showPrices}
          catalogues={catalogues}
          title={`More ${product.categoryName || 'equipment'}`}
        />
      )}
      <SiteFooter />
    </main>
  )
}
