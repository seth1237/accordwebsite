import { NextResponse } from 'next/server'
import { fail, formText, requireAdminApi, uploadFormImage } from '@/lib/admin-form'
import { getAllPosts, getPostBySlug } from '@/lib/blog'
import { createStoredBlog, getStoredBlogBySlug, parseBlogForm, validateStoredBlog } from '@/lib/blog-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const posts = await getAllPosts({ includeDrafts: true })
  return NextResponse.json({
    success: true,
    data: posts.map((post) => ({
      id: post.storedId || null,
      slug: post.slug,
      title: post.title,
      category: post.category,
      source: post.source,
      published: post.published !== false,
      publishedDate: post.publishedDate,
    })),
  })
}

export async function POST(request: Request) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  try {
    const form = await request.formData()
    const existingSlug = formText(form, 'slug')
    const existing = existingSlug ? await getStoredBlogBySlug(existingSlug) : null
    const parsed = parseBlogForm(form, existing)
    const uploaded = await uploadFormImage(form.get('cover'), 'tarumed/blog', parsed.slug || 'blog')
    if (uploaded?.secureUrl) parsed.featuredImage = uploaded.secureUrl
    const error = await validateStoredBlog(parsed)
    if (error) return fail(error)
    if (existing) {
      const { updateStoredBlog } = await import('@/lib/blog-store')
      const saved = await updateStoredBlog(existing._id, parsed)
      return NextResponse.json({ success: true, data: saved })
    }
    const bundled = await getPostBySlug(parsed.slug, { includeDrafts: true })
    const keepSlug = Boolean(bundled && !bundled.storedId)
    const saved = await createStoredBlog(parsed, keepSlug)
    return NextResponse.json({ success: true, data: saved })
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Could not save blog post')
  }
}
