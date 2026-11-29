import { redirect } from 'next/navigation'
import { getPostBySlug } from '@/lib/blog'
import { ROUTES } from '@/lib/routes'

export default async function LegacyPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  redirect(post ? `/blog/${post.slug}` : ROUTES.blog)
}
