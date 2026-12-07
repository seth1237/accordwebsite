import { ROUTES } from '@/lib/routes'
import { COMPANY } from '@/lib/utils'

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

export type BlogCta = {
  label: string
  link: string
  type?: 'product' | 'quote' | 'whatsapp' | 'ghost'
}

export type BlogFaq = {
  q: string
  a: string
}

export type BlogPost = {
  slug: string
  title: string
  metaTitle: string
  metaDescription: string
  focusKeyword: string
  secondaryKeywords: string[]
  category: BlogCategory
  tags?: string[]
  featuredImage: string
  featuredImageAlt: string
  authorName: string
  authorRole: string
  publishedDate: string
  updatedDate: string
  readingTime: number
  isFeatured?: boolean
  primaryCTA: BlogCta
  secondaryCTA: BlogCta
  whatsappCTA?: BlogCta
  relatedProducts: string[]
  relatedBlogs?: string[]
  faq: BlogFaq[]
  canonicalUrl?: string
  noindex?: boolean
  intro?: string
  bodyMarkdown: string
  bodyHtml: string
  introHtml: string
  restHtml: string
  headings: { id: string; text: string }[]
  source: 'mdx' | 'news' | 'stored'
  storedId?: string
  published?: boolean
}

export function slugifyBlogTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function defaultBlogFaq(topic = 'this equipment'): BlogFaq[] {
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

export function blogCategoryFromSlug(slug: string) {
  return BLOG_CATEGORIES.find((category) => blogCategorySlug(category) === slug) || null
}

export function isUsableBlogImage(url?: string) {
  if (!url) return false
  const value = url.trim().toLowerCase()
  if (!value) return false
  return !value.includes('/logo.png') && !value.includes('/logo.') && !value.includes('logo-christmas') && !value.endsWith('product-placeholder.svg')
}
