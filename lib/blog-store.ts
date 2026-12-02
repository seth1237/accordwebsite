import 'server-only'
import { ObjectId } from 'mongodb'
import { COMPANY } from '@/lib/utils'
import { ROUTES } from '@/lib/routes'
import { ensureIndexes, getCollection, isMongoConfigured } from '@/lib/mongodb'
import {
  isMysqlConfigured,
  mysqlDeleteDoc,
  mysqlGetDoc,
  mysqlInsertDoc,
  mysqlListDocs,
  mysqlUniqueSlug,
  mysqlUpdateDoc,
} from '@/lib/mysql'
import type { BlogPost } from '@/lib/blog-shared'

export type StoredBlogDoc = {
  _id: string
  published: boolean
  bodyMarkdown: string
  slug: string
  title: string
  metaTitle: string
  metaDescription: string
  focusKeyword: string
  secondaryKeywords: string[]
  category: string
  tags?: string[]
  featuredImage: string
  featuredImageAlt: string
  authorName: string
  authorRole: string
  publishedDate: string
  updatedDate: string
  readingTime?: number
  isFeatured?: boolean
  primaryCTA: { label: string; link: string; type?: 'product' | 'quote' | 'whatsapp' | 'ghost' }
  secondaryCTA: { label: string; link: string; type?: 'product' | 'quote' | 'whatsapp' | 'ghost' }
  whatsappCTA?: { label: string; link: string; type?: 'product' | 'quote' | 'whatsapp' | 'ghost' }
  relatedProducts: string[]
  relatedBlogs?: string[]
  faq: { q: string; a: string }[]
  canonicalUrl?: string
  noindex?: boolean
  intro?: string
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

async function blogLib() {
  return import('@/lib/blog')
}

async function toPost(doc: StoredBlogDoc): Promise<BlogPost | null> {
  const { frontmatterSchema, postFromFields, invalidateBlogCache: _c } = await blogLib()
  const parsed = frontmatterSchema.safeParse({
    ...doc,
    authorName: doc.authorName || COMPANY.name,
    authorRole: doc.authorRole || 'Sales & Biomedical Team',
    featuredImage: doc.featuredImage && !doc.featuredImage.includes('logo') ? doc.featuredImage : '',
    featuredImageAlt: doc.featuredImageAlt || `${doc.title} - Accord Medical Supplies`,
  })
  if (!parsed.success) {
    console.warn(`[blog] skipped stored slug ${doc.slug}: ${parsed.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`).join('; ')}`)
    return null
  }
  const post = postFromFields(parsed.data, doc.bodyMarkdown || '', 'stored')
  return { ...post, storedId: doc._id, published: doc.published !== false }
}

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || 'guide'
  if (isMysqlConfigured()) return mysqlUniqueSlug('blog', root, excludeId)
  const collection = await getCollection<StoredBlogDoc & { _id?: ObjectId }>('blogs')
  let slug = root
  let n = 2
  while (true) {
    const existing = await collection.findOne({ slug })
    if (!existing || (excludeId && String(existing._id) === excludeId)) return slug
    slug = `${root}-${n}`
    n += 1
  }
}

export function parseBlogForm(form: FormData, existing?: StoredBlogDoc | null): Omit<StoredBlogDoc, '_id'> {
  const title = String(form.get('title') || existing?.title || '').trim()
  const slug = slugify(String(form.get('slug') || existing?.slug || title))
  const product = String(form.get('productSlug') || '').trim()
  const split = (key: string, fallback: string[] = []) => {
    const raw = String(form.get(key) || '')
    const items = raw.split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean)
    return items.length ? items : fallback
  }
  const faq: { q: string; a: string }[] = []
  for (let i = 0; i < 6; i += 1) {
    const q = String(form.get(`faq_q_${i}`) || '').trim()
    const a = String(form.get(`faq_a_${i}`) || '').trim()
    if (q && a) faq.push({ q, a })
  }
  const relatedProducts = split('relatedProducts', product ? [product] : existing?.relatedProducts || [])
  const primaryLabel = String(form.get('primaryLabel') || existing?.primaryCTA?.label || '').trim()
  const primaryLink = String(form.get('primaryLink') || existing?.primaryCTA?.link || (product ? `/product/${product}` : ROUTES.products)).trim()
  const publishedDate = String(form.get('publishedDate') || existing?.publishedDate || today())
  const bodyMarkdown = String(form.get('bodyMarkdown') || existing?.bodyMarkdown || '').trim()
  const whatsappText = `Hi Accord Medical Supplies, I read your blog “${title}” and would like a quote.`
  return {
    published: String(form.get('published') || '') !== 'false',
    bodyMarkdown,
    slug,
    title,
    metaTitle: String(form.get('metaTitle') || existing?.metaTitle || `${title} | Accord Medical`).trim(),
    metaDescription: String(form.get('metaDescription') || existing?.metaDescription || '').trim(),
    focusKeyword: String(form.get('focusKeyword') || existing?.focusKeyword || title.toLowerCase()).trim(),
    secondaryKeywords: split('secondaryKeywords', existing?.secondaryKeywords || ['Kenya hospitals', 'request a quote']),
    category: String(form.get('category') || existing?.category || 'Buying Guides & Prices in Kenya'),
    tags: split('tags', existing?.tags || []),
    featuredImage: String(form.get('featuredImage') || existing?.featuredImage || '').replace(/.*logo\.png$/i, ''),
    featuredImageAlt: String(form.get('featuredImageAlt') || existing?.featuredImageAlt || `${title} - Accord Medical Supplies`),
    authorName: String(form.get('authorName') || existing?.authorName || COMPANY.name).trim(),
    authorRole: String(form.get('authorRole') || existing?.authorRole || 'Sales & Biomedical Team').trim(),
    publishedDate,
    updatedDate: today(),
    readingTime: Number(form.get('readingTime') || existing?.readingTime || 0) || undefined,
    isFeatured: String(form.get('isFeatured') || '') === 'true',
    primaryCTA: {
      label: primaryLabel || (product ? `View ${product.replace(/-/g, ' ')}` : 'Browse products'),
      link: primaryLink,
      type: 'product',
    },
    secondaryCTA: {
      label: String(form.get('secondaryLabel') || existing?.secondaryCTA?.label || 'Request a quote in 2 mins').trim(),
      link: String(form.get('secondaryLink') || existing?.secondaryCTA?.link || `${ROUTES.quote}?product=${encodeURIComponent(product || relatedProducts[0] || 'catalogue')}&source=blog-${slug}`).trim(),
      type: 'quote',
    },
    whatsappCTA: {
      label: String(form.get('whatsappLabel') || existing?.whatsappCTA?.label || 'Chat on WhatsApp for a quote').trim(),
      link: String(form.get('whatsappLink') || existing?.whatsappCTA?.link || `https://wa.me/${COMPANY.whatsapp}?text=${encodeURIComponent(whatsappText)}`).trim(),
      type: 'whatsapp',
    },
    relatedProducts: relatedProducts.slice(0, 6),
    relatedBlogs: split('relatedBlogs', existing?.relatedBlogs || []),
    faq: faq.length ? faq : existing?.faq || [],
    noindex: String(form.get('noindex') || '') === 'true',
  }
}

export async function validateStoredBlog(input: Omit<StoredBlogDoc, '_id'>) {
  const { frontmatterSchema } = await blogLib()
  const parsed = frontmatterSchema.safeParse(input)
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${issue.path.join('.') || 'field'} ${issue.message}`).join('; ')
  }
  if (!input.bodyMarkdown || input.bodyMarkdown.length < 80) return 'Write at least a short article body (intro plus two headings).'
  return ''
}

export async function listStoredBlogDocs(publishedOnly = false): Promise<StoredBlogDoc[]> {
  if (isMysqlConfigured()) return mysqlListDocs<StoredBlogDoc>('blog', publishedOnly)
  if (!isMongoConfigured()) return []
  await ensureIndexes()
  const collection = await getCollection<StoredBlogDoc & { _id?: ObjectId }>('blogs')
  const filter = publishedOnly ? { published: true } : {}
  const docs = await collection.find(filter).sort({ publishedDate: -1 }).toArray()
  return docs.map((doc) => ({ ...doc, _id: String(doc._id) })) as StoredBlogDoc[]
}

export async function listStoredBlogPosts(includeDrafts = false): Promise<BlogPost[]> {
  const docs = await listStoredBlogDocs(!includeDrafts)
  const posts = await Promise.all(docs.map(toPost))
  return posts.filter(Boolean) as BlogPost[]
}

export async function getStoredBlog(id: string): Promise<StoredBlogDoc | null> {
  if (isMysqlConfigured()) return mysqlGetDoc<StoredBlogDoc>('blog', id)
  if (!isMongoConfigured() || !ObjectId.isValid(id)) return null
  const collection = await getCollection<StoredBlogDoc & { _id?: ObjectId }>('blogs')
  const doc = await collection.findOne({ _id: new ObjectId(id) })
  return doc ? ({ ...doc, _id: String(doc._id) } as StoredBlogDoc) : null
}

export async function getStoredBlogBySlug(slug: string): Promise<StoredBlogDoc | null> {
  const docs = await listStoredBlogDocs(false)
  return docs.find((doc) => doc.slug === slug) || null
}

async function bustCache() {
  const { invalidateBlogCache } = await blogLib()
  invalidateBlogCache()
}

export async function createStoredBlog(input: Omit<StoredBlogDoc, '_id'>, keepSlug = false): Promise<StoredBlogDoc> {
  const slug = keepSlug ? slugify(input.slug) : await uniqueSlug(input.slug || input.title)
  const payload = { ...input, slug }
  let saved: StoredBlogDoc
  if (isMysqlConfigured()) {
    saved = await mysqlInsertDoc<StoredBlogDoc>('blog', payload)
  } else {
    await ensureIndexes()
    const collection = await getCollection<StoredBlogDoc & { _id?: ObjectId }>('blogs')
    const result = await collection.insertOne({ ...payload } as StoredBlogDoc & { _id?: ObjectId })
    saved = { ...payload, _id: String(result.insertedId) }
  }
  await bustCache()
  return saved
}

export async function updateStoredBlog(id: string, input: Omit<StoredBlogDoc, '_id'>): Promise<StoredBlogDoc | null> {
  const slug = await uniqueSlug(input.slug || input.title, id)
  const payload = { ...input, slug }
  let saved: StoredBlogDoc | null
  if (isMysqlConfigured()) {
    saved = await mysqlUpdateDoc<StoredBlogDoc>('blog', id, payload)
  } else {
    if (!ObjectId.isValid(id)) return null
    const collection = await getCollection<StoredBlogDoc & { _id?: ObjectId }>('blogs')
    await collection.updateOne({ _id: new ObjectId(id) }, { $set: payload })
    saved = await getStoredBlog(id)
  }
  await bustCache()
  return saved
}

export async function seedMissingBlogPosts(posts: BlogPost[]) {
  if (!posts.length) return
  if (!isMysqlConfigured() && !isMongoConfigured()) return
  const existing = await listStoredBlogDocs(false)
  const slugs = new Set(existing.map((doc) => doc.slug))
  for (const post of posts) {
    if (slugs.has(post.slug)) continue
    const payload: Omit<StoredBlogDoc, '_id'> = {
      published: post.published !== false,
      bodyMarkdown: post.bodyMarkdown,
      slug: post.slug,
      title: post.title,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
      focusKeyword: post.focusKeyword,
      secondaryKeywords: post.secondaryKeywords,
      category: post.category,
      tags: post.tags,
      featuredImage: post.featuredImage && !post.featuredImage.includes('logo') ? post.featuredImage : '',
      featuredImageAlt: post.featuredImageAlt,
      authorName: post.authorName,
      authorRole: post.authorRole,
      publishedDate: post.publishedDate,
      updatedDate: post.updatedDate,
      readingTime: post.readingTime,
      isFeatured: post.isFeatured,
      primaryCTA: post.primaryCTA,
      secondaryCTA: post.secondaryCTA,
      whatsappCTA: post.whatsappCTA,
      relatedProducts: post.relatedProducts,
      relatedBlogs: post.relatedBlogs,
      faq: post.faq,
      noindex: post.noindex,
      intro: post.intro,
    }
    const error = await validateStoredBlog(payload)
    if (error) {
      console.warn(`[blog] skip seed ${post.slug}: ${error}`)
      continue
    }
    await createStoredBlog(payload, true)
    slugs.add(post.slug)
  }
}

export async function deleteStoredBlog(id: string): Promise<StoredBlogDoc | null> {
  const existing = await getStoredBlog(id)
  if (!existing) return null
  if (isMysqlConfigured()) await mysqlDeleteDoc<StoredBlogDoc>('blog', id)
  else if (ObjectId.isValid(id)) {
    const collection = await getCollection<StoredBlogDoc & { _id?: ObjectId }>('blogs')
    await collection.deleteOne({ _id: new ObjectId(id) })
  }
  await bustCache()
  return existing
}
