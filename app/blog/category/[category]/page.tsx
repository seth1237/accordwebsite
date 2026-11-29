import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { BlogCard } from '@/components/blog/blog-card'
import {
  BLOG_CATEGORIES,
  blogCategoryFromSlug,
  blogCategoryHref,
  blogCategorySlug,
  getPostsByCategory,
} from '@/lib/blog'
import { pageMetadata } from '@/lib/seo'
import { ROUTES } from '@/lib/routes'
import { COMPANY } from '@/lib/utils'

export function generateStaticParams() {
  return BLOG_CATEGORIES.map((category) => ({ category: blogCategorySlug(category) }))
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params
  const name = blogCategoryFromSlug(category)
  if (!name) return { title: COMPANY.name, robots: { index: false, follow: true } }
  return pageMetadata({
    title: `${name} guides | Accord Medical Supplies`,
    description: `${name} buying guides for hospitals and clinics in Kenya. Request a quote from Accord Medical Supplies Ltd.`,
    path: blogCategoryHref(name),
    absoluteTitle: true,
  })
}

export default async function BlogCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const name = blogCategoryFromSlug(category)
  if (!name) notFound()
  const posts = await getPostsByCategory(category)

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="shell section blog-index">
        <Breadcrumbs
          items={[
            HOME_CRUMB,
            { name: 'Blog', path: ROUTES.blog },
            { name, path: blogCategoryHref(name) },
          ]}
        />
        <span className="kicker">Blog</span>
        <h1 className="page-title">{name}</h1>
        <p className="hero-lede">Guides in this category for hospitals and clinics in Kenya. Accord Medical Supplies Ltd — not Accord Healthcare.</p>
        {posts.length ? (
          <div className="blog-grid">
            {posts.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
        ) : (
          <p className="empty-state">
            No posts in this category yet. <Link href={ROUTES.products}>Browse products</Link> or{' '}
            <Link href={ROUTES.blog}>see all guides</Link>.
          </p>
        )}
      </section>
      <SiteFooter />
    </main>
  )
}
