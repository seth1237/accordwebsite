import Link from 'next/link'
import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { BlogCard } from '@/components/blog/blog-card'
import { BLOG_CATEGORIES, blogCategoryHref, getAllPosts, getFeaturedPost } from '@/lib/blog'
import { pageMetadata } from '@/lib/seo'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = pageMetadata({
  title: 'Medical Equipment Blog Kenya | Buying Guides & Prices',
  description:
    'Buying guides for hospital, laboratory and theatre equipment in Kenya. Request a quote from Accord Medical Supplies Ltd — not Accord Healthcare.',
  path: ROUTES.blog,
  absoluteTitle: true,
})

export default async function BlogIndexPage() {
  const [posts, featured] = await Promise.all([getAllPosts(), getFeaturedPost()])
  const rest = posts.filter((post) => post.slug !== featured?.slug)

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="shell section blog-index">
        <Breadcrumbs items={[HOME_CRUMB, { name: 'Blog', path: ROUTES.blog }]} />
        <span className="kicker">Blog</span>
        <h1 className="page-title">Equipment <em>guides.</em></h1>
        <p className="hero-lede">
          Practical buying notes for hospitals and clinics in Kenya. Every article ends with a product page, quote form
          or WhatsApp — from Accord Medical Supplies Ltd, not Accord Healthcare.
        </p>
        <nav className="blog-cat-nav" aria-label="Blog categories">
          {BLOG_CATEGORIES.map((category) => (
            <Link key={category} href={blogCategoryHref(category)} className="chip">{category}</Link>
          ))}
        </nav>
        {featured ? <BlogCard post={featured} featured /> : null}
        <div className="blog-grid">
          {rest.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
        {posts.length === 0 ? (
          <p className="empty-state">
            No posts yet. <Link href={ROUTES.products}>Browse products</Link> while we publish the next guide.
          </p>
        ) : null}
      </section>
      <SiteFooter />
    </main>
  )
}
