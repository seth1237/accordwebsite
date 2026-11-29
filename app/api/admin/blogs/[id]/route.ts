import { NextResponse } from 'next/server'
import { fail, requireAdminApi, uploadFormImage } from '@/lib/admin-form'
import { deleteStoredBlog, getStoredBlog, parseBlogForm, updateStoredBlog, validateStoredBlog } from '@/lib/blog-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const { id } = await context.params
  const existing = await getStoredBlog(id)
  if (!existing) return fail('Blog post not found', 404)
  try {
    const form = await request.formData()
    const parsed = parseBlogForm(form, existing)
    const uploaded = await uploadFormImage(form.get('cover'), 'tarumed/blog', parsed.slug || existing.slug)
    if (uploaded?.secureUrl) parsed.featuredImage = uploaded.secureUrl
    const error = await validateStoredBlog(parsed)
    if (error) return fail(error)
    const saved = await updateStoredBlog(id, parsed)
    return NextResponse.json({ success: true, data: saved })
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Could not update blog post')
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const { id } = await context.params
  const removed = await deleteStoredBlog(id)
  if (!removed) return fail('Blog post not found', 404)
  return NextResponse.json({ success: true })
}
