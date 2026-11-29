import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { BlogLayout } from '@/components/blog/blog-layout'
import { getAllPosts, getPostBySlug, getRelatedPosts, isUsableBlogImage } from '@/lib/blog'
import { pageMetadata } from '@/lib/seo'
import { getCatalog, getPriceVisibility } from '@/lib/site-data'
import { COMPANY } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export async function generateStaticParams() {
  return (await getAllPosts()).map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return { title: COMPANY.name, robots: { index: false, follow: true } }
  return pageMetadata({
    title: post.metaTitle,
    description: post.metaDescription,
    path: `/blog/${post.slug}`,
    image: isUsableBlogImage(post.featuredImage) ? post.featuredImage : undefined,
    absoluteTitle: true,
    type: 'article',
    index: post.noindex ? false : true,
  })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()
  const [catalog, showPrices, relatedPosts] = await Promise.all([
    getCatalog().catch(() => null),
    getPriceVisibility().catch(() => false),
    getRelatedPosts(post),
  ])
  const products = (catalog?.products || []).filter((product) => post.relatedProducts.includes(product.slug))
  if (products.length < post.relatedProducts.length) {
    const missing = post.relatedProducts.filter((id) => !products.some((product) => product.slug === id))
    if (missing.length) console.warn(`[blog] missing product slugs on ${post.slug}: ${missing.join(', ')}`)
  }
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <BlogLayout post={post} products={products} relatedPosts={relatedPosts} showPrices={showPrices} />
      <SiteFooter />
    </main>
  )
}
