import Link from 'next/link'
import { JsonLd } from '@/components/json-ld'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { AuthorBox } from '@/components/blog/author-box'
import { BlogCard } from '@/components/blog/blog-card'
import { FAQSection } from '@/components/blog/faq-section'
import { ProductCTA } from '@/components/blog/product-cta'
import { RelatedProducts } from '@/components/blog/related-products'
import { TableOfContents } from '@/components/blog/table-of-contents'
import { WhatsAppCTA } from '@/components/blog/whatsapp-cta'
import { blogCategoryHref, blogHref, isUsableBlogImage, type BlogPost } from '@/lib/blog-shared'
import { type CatalogProduct } from '@/lib/catalog'
import { ROUTES } from '@/lib/routes'
import { COMPANY } from '@/lib/utils'
import { absoluteUrl } from '@/lib/seo'

export function BlogLayout({
  post,
  products,
  relatedPosts,
  showPrices = false,
}: {
  post: BlogPost
  products: CatalogProduct[]
  relatedPosts: BlogPost[]
  showPrices?: boolean
}) {
  const [beforeMid, afterMid] = post.restHtml.split('<!--BLOG_MID_CTA-->')
  const crumbs = [
    HOME_CRUMB,
    { name: 'Blog', path: ROUTES.blog },
    { name: post.category, path: blogCategoryHref(post.category) },
    { name: post.title, path: blogHref(post.slug) },
  ]
  const image = post.featuredImage.startsWith('http') ? post.featuredImage : absoluteUrl(post.featuredImage)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.metaDescription,
        image,
        datePublished: post.publishedDate,
        dateModified: post.updatedDate,
        author: { '@type': 'Person', name: post.authorName, jobTitle: post.authorRole },
        publisher: { '@id': `${COMPANY.url}/#organization` },
        mainEntityOfPage: post.canonicalUrl,
        keywords: [post.focusKeyword, ...post.secondaryKeywords].join(', '),
      },
      {
        '@type': 'FAQPage',
        mainEntity: post.faq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  }

  return (
    <article className="shell section blog-post" itemScope itemType="https://schema.org/BlogPosting">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={crumbs} />
      <header className="blog-header">
        <h1 itemProp="headline">{post.title}</h1>
        <div className="blog-intro" dangerouslySetInnerHTML={{ __html: post.introHtml }} />
        <p className="blog-meta-row">
          <span>{post.authorName}</span>
          <span>Published {post.publishedDate}</span>
          <span>Updated {post.updatedDate}</span>
          <span>{post.readingTime} min read</span>
          <Link href={blogCategoryHref(post.category)} className="blog-chip">{post.category}</Link>
        </p>
        {isUsableBlogImage(post.featuredImage) ? (
          <figure className="blog-hero-image">
            <img src={post.featuredImage} alt={post.featuredImageAlt} width={1200} height={630} />
            <figcaption>{post.featuredImageAlt}</figcaption>
          </figure>
        ) : null}
      </header>
      <TableOfContents headings={post.headings} />
      <div className="blog-body" dangerouslySetInnerHTML={{ __html: beforeMid || '' }} />
      {afterMid !== undefined ? (
        <div className="blog-mid-cta">
          <ProductCTA label={post.primaryCTA.label} link={post.primaryCTA.link} variant="primary" source={post.slug} />
          <ProductCTA label={post.secondaryCTA.label} link={post.secondaryCTA.link} variant="quote" source={post.slug} />
        </div>
      ) : null}
      {afterMid ? <div className="blog-body" dangerouslySetInnerHTML={{ __html: afterMid }} /> : null}
      <FAQSection items={post.faq} />
      <div className="blog-end-cta">
        <h2>Next step</h2>
        <p>Request a quote from Accord Medical Supplies Ltd — a Kenyan hospital equipment supplier, not Accord Healthcare.</p>
        <div className="blog-end-cta-row">
          <ProductCTA label={post.primaryCTA.label} link={post.primaryCTA.link} variant="primary" source={post.slug} />
          <ProductCTA label={post.secondaryCTA.label} link={post.secondaryCTA.link} variant="quote" source={post.slug} />
          <WhatsAppCTA
            label={post.whatsappCTA?.label || 'Chat on WhatsApp for a quote'}
            link={post.whatsappCTA?.link}
            title={post.title}
            source={post.slug}
          />
        </div>
      </div>
      <RelatedProducts products={products} source={post.slug} showPrices={showPrices} />
      {relatedPosts.length ? (
        <section className="blog-related-blogs" aria-labelledby="blog-related-blogs-heading">
          <h2 id="blog-related-blogs-heading">Related guides</h2>
          <div className="blog-related-blog-grid">
            {relatedPosts.map((item) => (
              <BlogCard key={item.slug} post={item} />
            ))}
          </div>
        </section>
      ) : null}
      <AuthorBox post={post} />
      <WhatsAppCTA
        label={post.whatsappCTA?.label || 'Chat on WhatsApp for a quote'}
        link={post.whatsappCTA?.link}
        title={post.title}
        sticky
        source={post.slug}
      />
    </article>
  )
}
