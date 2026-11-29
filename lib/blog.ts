import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { z } from 'zod'
import { marked } from 'marked'
import { newsPosts } from '@/lib/news'
import { ROUTES } from '@/lib/routes'
import { COMPANY } from '@/lib/utils'
import { productPhotoUrl, type CatalogProduct } from '@/lib/catalog'

export const BLOG_CATEGORIES = [
  'Hospital Equipment',
  'Laboratory Equipment',
  'Maternity & Delivery',
  'ICU & Theatre',
  'Dental Equipment',
  'Imaging / Radiology',
  'Renal & Dialysis',
  'Homecare',
  'Buying Guides & Prices in Kenya',
  'Maintenance & Biomedical Services',
] as const

export type BlogCategory = (typeof BLOG_CATEGORIES)[number]

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog')

const ctaSchema = z.object({
  label: z.string().min(3),
  link: z.string().min(1),
  type: z.enum(['product', 'quote', 'whatsapp', 'ghost']).optional(),
})

const faqSchema = z.object({
  q: z.string().min(8),
  a: z.string().min(12),
})

const frontmatterSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(12),
  metaTitle: z.string().min(12),
  metaDescription: z.string().min(40).max(180),
  focusKeyword: z.string().min(3),
  secondaryKeywords: z.array(z.string().min(2)).min(2).max(8),
  category: z.enum(BLOG_CATEGORIES),
  tags: z.array(z.string()).optional(),
  featuredImage: z.preprocess((value) => String(value || ''), z.string()),
  featuredImageAlt: z.string().min(8),
  authorName: z.string().min(3),
  authorRole: z.string().min(3),
  publishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updatedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  readingTime: z.number().int().positive().optional(),
  isFeatured: z.boolean().optional(),
  primaryCTA: ctaSchema,
  secondaryCTA: ctaSchema,
  whatsappCTA: ctaSchema.optional(),
  relatedProducts: z.array(z.string()).min(1).max(6),
  relatedBlogs: z.array(z.string()).optional(),
  faq: z.array(faqSchema).min(3).max(8),
  canonicalUrl: z.string().url().optional(),
  noindex: z.boolean().optional(),
  intro: z.string().min(40).optional(),
})

export type BlogCta = z.infer<typeof ctaSchema>
export type BlogFaq = z.infer<typeof faqSchema>

export type BlogPost = z.infer<typeof frontmatterSchema> & {
  bodyMarkdown: string
  bodyHtml: string
  introHtml: string
  restHtml: string
  readingTime: number
  headings: { id: string; text: string }[]
  source: 'mdx' | 'news' | 'stored'
  storedId?: string
  published?: boolean
}

export { frontmatterSchema }

export function slugifyBlogTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function defaultBlogFaq(topic = 'this equipment'): BlogFaq[] {
  return defaultFaq(topic)
}

export function postFromFields(data: z.infer<typeof frontmatterSchema>, bodyMarkdown: string, source: BlogPost['source'] = 'stored'): BlogPost {
  return finalizePost(data, bodyMarkdown, source)
}

const TAG_CATEGORY: Record<string, BlogCategory> = {
  Maternity: 'Maternity & Delivery',
  Laboratory: 'Laboratory Equipment',
  Diagnostics: 'Laboratory Equipment',
  Projects: 'Maternity & Delivery',
  Theatre: 'ICU & Theatre',
  'Clinical insight': 'Laboratory Equipment',
  'Company news': 'Buying Guides & Prices in Kenya',
}

export function blogCategorySlug(category: string) {
  return category
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\//g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function blogHref(slug: string) {
  return `/blog/${slug}`
}

export function blogCategoryHref(category: string) {
  return `/blog/category/${blogCategorySlug(category)}`
}

export function quoteFromBlogHref(productSlug: string, blogSlug: string) {
  const params = new URLSearchParams({ product: productSlug, source: `blog-${blogSlug}` })
  return `${ROUTES.quote}?${params.toString()}`
}

export function contactFromBlogHref(productSlug: string, blogSlug: string) {
  const params = new URLSearchParams({ product: productSlug, source: `blog-${blogSlug}` })
  return `${ROUTES.contact}?${params.toString()}`
}

export function blogWhatsAppHref(title: string, extra = '') {
  const text = extra || `Hi Accord Medical Supplies, I read your blog “${title}” and would like a quote.`
  return `https://wa.me/${COMPANY.whatsapp}?text=${encodeURIComponent(text)}`
}

function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function wordCount(text: string) {
  return text.split(/\s+/).filter(Boolean).length
}

export function markdownToHtml(markdown: string) {
  const raw = marked.parse(markdown, { gfm: true, async: false, breaks: false }) as string
  return raw.replace(/<h([2-3])>([\s\S]*?)<\/h\1>/g, (_, level, inner) => {
    const text = String(inner).replace(/<[^>]+>/g, '')
    const id = headingId(text)
    return `<h${level} id="${id}">${inner}</h${level}>`
  })
}

function extractHeadings(html: string) {
  return [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((match) => ({
    id: match[1],
    text: match[2].replace(/<[^>]+>/g, '').trim(),
  }))
}

function splitIntro(markdown: string, introOverride?: string) {
  const trimmed = markdown.trim()
  const parts = trimmed.split(/\n{2,}/)
  const intro = introOverride || parts[0] || ''
  const rest = introOverride ? trimmed : parts.slice(1).join('\n\n')
  return { intro, rest }
}

function injectMidCta(html: string, marker: string) {
  let seen = 0
  return html.replace(/<\/h2>/g, (match) => {
    seen += 1
    return seen === 2 ? `${match}${marker}` : match
  })
}

function readingMinutes(markdown: string, override?: number) {
  if (override && override > 0) return override
  return Math.max(1, Math.round(wordCount(markdown) / 200))
}

function finalizePost(data: z.infer<typeof frontmatterSchema>, bodyMarkdown: string, source: BlogPost['source']): BlogPost {
  const { intro, rest } = splitIntro(bodyMarkdown, data.intro)
  const introHtml = markdownToHtml(intro)
  const restHtml = injectMidCta(markdownToHtml(rest), '<!--BLOG_MID_CTA-->')
  const bodyHtml = `${introHtml}${restHtml}`
  return {
    ...data,
    bodyMarkdown,
    introHtml,
    restHtml,
    bodyHtml,
    readingTime: readingMinutes(bodyMarkdown, data.readingTime),
    headings: extractHeadings(restHtml),
    source,
    canonicalUrl: data.canonicalUrl || `${COMPANY.url}${blogHref(data.slug)}`,
    whatsappCTA: data.whatsappCTA || {
      label: 'Chat on WhatsApp for a quote',
      link: blogWhatsAppHref(data.title),
      type: 'whatsapp',
    },
  }
}

function loadMdxPosts(): BlogPost[] {
  if (!fs.existsSync(CONTENT_DIR)) return []
  const files = fs.readdirSync(CONTENT_DIR).filter((file) => file.endsWith('.mdx') || file.endsWith('.md'))
  return files.map((file) => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8')
    const parsed = matter(raw)
    const result = frontmatterSchema.safeParse(parsed.data)
    if (!result.success) {
      throw new Error(`Invalid blog frontmatter in ${file}: ${result.error.issues.map((issue) => issue.path.join('.') + ' ' + issue.message).join('; ')}`)
    }
    if (result.data.slug !== file.replace(/\.mdx?$/, '')) {
      throw new Error(`Blog slug mismatch in ${file}: frontmatter slug must match filename`)
    }
    return finalizePost(result.data, parsed.content.trim(), 'mdx')
  })
}

function defaultFaq(topic: string): BlogFaq[] {
  return [
    {
      q: `Do you supply ${topic} in Kenya?`,
      a: 'Yes. Accord Medical Supplies Ltd supplies hospital, laboratory and theatre equipment from the Nairobi warehouse, with sales support in Eldoret. Request a quote for the model you need.',
    },
    {
      q: 'Do you deliver outside Nairobi?',
      a: 'Yes. We deliver nationwide from the Nairobi warehouse and can arrange installation and after-sales support.',
    },
    {
      q: 'Is installation included?',
      a: 'Installation and after-sales support are quoted with the equipment. Tell us the facility location and power setup when you request a quote.',
    },
    {
      q: 'Are you Accord Healthcare?',
      a: 'No. We are Accord Medical Supplies Ltd, a Kenyan medical equipment supplier. We are not Accord Healthcare pharmaceuticals.',
    },
  ]
}

function newsToBlog(): BlogPost[] {
  return newsPosts.flatMap((post) => {
    const category = TAG_CATEGORY[post.tag] || 'Buying Guides & Prices in Kenya'
    const relatedProducts = (post.related || [])
      .filter((item) => item.href.startsWith('/product/'))
      .map((item) => item.href.replace('/product/', ''))
      .slice(0, 3)
    const steps = post.steps?.length
      ? `\n\n## ${post.stepsHeading || 'Equipment list'}\n\n${post.steps.map((step) => `### ${step.title}\n\n${step.copy}`).join('\n\n')}`
      : ''
    const body = `${post.body[0] || post.summary}\n\n## ${post.tag} equipment in Kenya\n\n${post.body.slice(1).join('\n\n')}${steps}\n\n## Request a quote\n\nAsk Accord Medical Supplies Ltd for pricing, installation and availability in Kenya. We are not Accord Healthcare.`
    const productSlug = relatedProducts[0] || 'catalogue'
    const parsed = frontmatterSchema.safeParse({
      slug: post.slug,
      title: post.title,
      metaTitle: post.title.length > 54 ? post.title.slice(0, 54) : `${post.title} | Accord Medical`,
      metaDescription: `${post.summary} Request a quote from Accord Medical Supplies Ltd.`.slice(0, 160),
      focusKeyword: post.title.toLowerCase(),
      secondaryKeywords: [post.tag, 'Kenya hospitals', 'request a quote'],
      category,
      tags: [post.tag],
      featuredImage: '',
      featuredImageAlt: `${post.title} - Accord Medical Supplies`,
      authorName: COMPANY.name,
      authorRole: 'Sales & Biomedical Team',
      publishedDate: post.isoDate,
      updatedDate: post.isoDate,
      isFeatured: false,
      primaryCTA: {
        label: relatedProducts[0] ? `View ${post.related?.[0]?.label || 'product'}` : 'Browse products',
        link: relatedProducts[0] ? `/product/${relatedProducts[0]}` : ROUTES.products,
        type: 'product',
      },
      secondaryCTA: {
        label: 'Request a quote in 2 mins',
        link: quoteFromBlogHref(productSlug, post.slug),
        type: 'quote',
      },
      relatedProducts: relatedProducts.length ? relatedProducts : ['3-part-hematology-analyzer-z3'],
      relatedBlogs: [],
      faq: defaultFaq(post.tag.toLowerCase()),
    })
    if (!parsed.success) {
      console.warn(`[blog] skipped news slug ${post.slug}: ${parsed.error.issues.map((issue) => issue.path.join('.') + ' ' + issue.message).join('; ')}`)
      return []
    }
    return [finalizePost(parsed.data, body, 'news')]
  })
}

let cache: BlogPost[] | null = null

export function invalidateBlogCache() {
  cache = null
}

function sortPosts(posts: BlogPost[]) {
  return [...posts].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.title.localeCompare(b.title))
}

export async function getAllPosts(options?: { includeDrafts?: boolean }): Promise<BlogPost[]> {
  const includeDrafts = Boolean(options?.includeDrafts)
  if (!includeDrafts && process.env.NODE_ENV === 'production' && cache) return cache
  const mdx = loadMdxPosts()
  const fromNews = newsToBlog()
  let stored: BlogPost[] = []
  try {
    const store = await import('@/lib/blog-store')
    await store.seedMissingBlogPosts([...mdx, ...fromNews])
    stored = await store.listStoredBlogPosts(true)
  } catch (error) {
    console.warn('[blog] stored posts unavailable', error instanceof Error ? error.message : error)
  }
  const storedSlugs = new Set(stored.map((post) => post.slug))
  const mdxKeep = mdx.filter((post) => !storedSlugs.has(post.slug))
  const mdxSlugs = new Set(mdxKeep.map((post) => post.slug))
  const newsKeep = fromNews.filter((post) => !storedSlugs.has(post.slug) && !mdxSlugs.has(post.slug))
  const visibleStored = includeDrafts ? stored : stored.filter((post) => post.published !== false)
  let posts = sortPosts([...visibleStored, ...mdxKeep, ...newsKeep])
  try {
    const { getCatalog } = await import('@/lib/site-data')
    const catalog = await getCatalog().catch(() => null)
    posts = applyCatalogImages(posts, catalog?.products || [])
  } catch {}
  if (!includeDrafts && process.env.NODE_ENV === 'production') cache = posts
  return posts
}

export async function getPostBySlug(slug: string, options?: { includeDrafts?: boolean }) {
  return (await getAllPosts(options)).find((post) => post.slug === slug) || null
}

export async function getPostsByCategory(categoryOrSlug: string) {
  const key = decodeURIComponent(categoryOrSlug)
  return (await getAllPosts()).filter((post) => post.category === key || blogCategorySlug(post.category) === key)
}

export async function getFeaturedPost() {
  const posts = await getAllPosts()
  return posts.find((post) => post.isFeatured) || posts[0] || null
}

export async function getRelatedPosts(post: BlogPost, limit = 3) {
  const all = await getAllPosts()
  const requested = (post.relatedBlogs || [])
    .map((slug) => all.find((item) => item.slug === slug))
    .filter(Boolean) as BlogPost[]
  const extra = all.filter((item) => item.slug !== post.slug && item.category === post.category && !requested.some((row) => row.slug === item.slug))
  return [...requested, ...extra].slice(0, limit)
}

export function blogCategoryFromSlug(slug: string) {
  return BLOG_CATEGORIES.find((category) => blogCategorySlug(category) === slug) || null
}

export function isUsableBlogImage(url?: string) {
  if (!url) return false
  const value = url.trim().toLowerCase()
  if (!value) return false
  return !value.includes('/logo.png') && !value.includes('/logo.') && !value.endsWith('product-placeholder.svg')
}

function productSlugFromPost(post: Pick<BlogPost, 'relatedProducts' | 'primaryCTA'>) {
  const fromCta = String(post.primaryCTA?.link || '').match(/\/product\/([^/?#]+)/)
  return post.relatedProducts?.[0] || fromCta?.[1] || ''
}

export function applyCatalogImages(posts: BlogPost[], products: CatalogProduct[]) {
  const bySlug = new Map(products.map((product) => [product.slug, product]))
  return posts.map((post) => {
    if (isUsableBlogImage(post.featuredImage)) return post
    const product = bySlug.get(productSlugFromPost(post))
    const photo = productPhotoUrl(product)
    if (!photo) return { ...post, featuredImage: '' }
    return {
      ...post,
      featuredImage: photo,
      featuredImageAlt: post.featuredImageAlt || `${product?.name || post.title} - Accord Medical Supplies`,
    }
  })
}
