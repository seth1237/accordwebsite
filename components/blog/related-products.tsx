import Link from 'next/link'
import { PLACEHOLDER_IMAGE, displayPrice, productHref, productImageSrc, type CatalogProduct } from '@/lib/catalog'
import { ProductCTA } from '@/components/blog/product-cta'

export function RelatedProducts({
  products,
  source,
  showPrices = false,
}: {
  products: CatalogProduct[]
  source?: string
  showPrices?: boolean
}) {
  if (!products.length) return null
  return (
    <section className="blog-related-products" aria-labelledby="blog-related-products-heading">
      <h2 id="blog-related-products-heading">Related equipment</h2>
      <div className="blog-related-grid">
        {products.map((product) => (
          <article key={product.id} className="blog-related-card">
            <Link href={productHref(product)} className="blog-related-image" data-blog-cta="related-product" data-blog-source={source}>
              <img src={productImageSrc(product, 400) || PLACEHOLDER_IMAGE} alt={product.name} width={400} height={300} loading="lazy" decoding="async" />
            </Link>
            <p className="blog-chip">{product.categoryName || 'Equipment'}</p>
            <h3><Link href={productHref(product)}>{product.name}</Link></h3>
            <p>{displayPrice(product, showPrices)}</p>
            <ProductCTA label={`View ${product.name}`} link={productHref(product)} variant="primary" source={source} />
          </article>
        ))}
      </div>
    </section>
  )
}
