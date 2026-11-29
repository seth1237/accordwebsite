import { AdminBlogPanel } from '@/components/admin-blog-panel'
import { getAllPosts } from '@/lib/blog'
import { getCatalog } from '@/lib/site-data'

export const dynamic = 'force-dynamic'

export default async function AdminBlogPage() {
  const [posts, catalog] = await Promise.all([
    getAllPosts({ includeDrafts: true }).catch(() => []),
    getCatalog().catch(() => null),
  ])
  const products = (catalog?.products || [])
    .map((product) => ({ slug: product.slug, name: product.name }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return <AdminBlogPanel posts={posts} products={products} />
}
