'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BLOG_CATEGORIES, blogHref, defaultBlogFaq, isUsableBlogImage, slugifyBlogTitle, type BlogPost } from '@/lib/blog-shared'
import { COMPANY } from '@/lib/utils'

type ProductOption = { slug: string; name: string }

const emptyFaq = defaultBlogFaq('this equipment')

function padFaq(items: BlogPost['faq'] | undefined) {
  const rows = [...(items || [])]
  while (rows.length < 4) rows.push({ q: emptyFaq[rows.length]?.q || '', a: emptyFaq[rows.length]?.a || '' })
  return rows.slice(0, 6)
}

export function AdminBlogPanel({ posts, products }: { posts: BlogPost[]; products: ProductOption[] }) {
  const router = useRouter()
  const [selectedKey, setSelectedKey] = useState<string | 'new' | null>(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const selected = useMemo(
    () => posts.find((post) => (post.storedId || post.slug) === selectedKey) || null,
    [posts, selectedKey],
  )

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    data.set('published', data.get('published') ? 'true' : 'false')
    data.set('isFeatured', data.get('isFeatured') ? 'true' : 'false')
    data.set('noindex', data.get('noindex') ? 'true' : 'false')
    setSaving(true)
    setMessage('')
    const storedId = selected?.storedId
    const url = storedId ? `/api/admin/blogs/${storedId}` : '/api/admin/blogs'
    const response = await fetch(url, { method: storedId ? 'PATCH' : 'POST', body: data })
    const payload = await response.json().catch(() => ({}))
    setSaving(false)
    if (!response.ok) {
      setMessage(payload.message || 'Could not save blog post')
      return
    }
    setMessage(payload.data?.published === false ? 'Draft saved.' : 'Blog post saved. It is live on /blog.')
    setSelectedKey(payload.data?._id || selectedKey)
    router.refresh()
  }

  async function remove() {
    if (!selected?.storedId) return
    if (!window.confirm('Remove this admin blog post? File-based guides stay on the site.')) return
    const response = await fetch(`/api/admin/blogs/${selected.storedId}`, { method: 'DELETE' })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok) {
      setMessage(payload.message || 'Could not delete blog post')
      return
    }
    setSelectedKey(null)
    setMessage('Admin blog post deleted.')
    router.refresh()
  }

  const values = selected
  const faqs = padFaq(values?.faq)
  const productSlug = values?.relatedProducts?.[0] || values?.primaryCTA?.link.replace(/^\/product\//, '') || ''

  return (
    <>
      <header className="admin-header">
        <div>
          <span className="admin-eyebrow">Accord Medical Supplies</span>
          <h1>Blog</h1>
        </div>
        <button type="button" className="button button-primary" onClick={() => { setSelectedKey('new'); setMessage('') }}>
          New post
        </button>
      </header>
      {message ? <p className="admin-message">{message}</p> : null}
      <div className="admin-card">
        <div className="card-title">
          <div>
            <h3>Published and draft guides</h3>
            <span>Posts created here go live at /blog. Use product slugs from the catalogue — do not type prices.</span>
          </div>
        </div>
        {posts.length === 0 ? <p className="text-muted-foreground">No posts yet.</p> : null}
        <div className="admin-product-list">
          {posts.map((post) => {
            const key = post.storedId || post.slug
            return (
              <article key={key} className="admin-product-block">
                <button type="button" className={`admin-product${selectedKey === key ? ' is-selected' : ''}`} onClick={() => { setSelectedKey(key); setMessage('') }}>
                  {isUsableBlogImage(post.featuredImage) ? <img src={post.featuredImage} alt="" /> : <span className="admin-job-placeholder" />}
                  <div>
                    <b>{post.title}</b>
                    <small>
                      {post.category} · {post.source === 'stored' ? 'Admin' : post.source === 'mdx' ? 'File' : 'Insight'}
                      {post.published === false ? ' · Draft' : ''}
                    </small>
                  </div>
                </button>
              </article>
            )
          })}
        </div>
      </div>

      {selectedKey ? (
        <form key={selectedKey} className="admin-card admin-job-form" onSubmit={save}>
          <div className="card-title">
            <div>
              <h3>{values ? 'Edit post' : 'New post'}</h3>
              <span>One H1 from the title. Put secondary keywords in H2s in the body. End with a product, quote, or WhatsApp CTA.</span>
            </div>
            {values?.slug ? (
              <a className="button button-outline button-compact" href={blogHref(values.slug)} target="_blank" rel="noreferrer">View</a>
            ) : null}
          </div>
          <label>Title<input name="title" required minLength={12} defaultValue={values?.title || ''} placeholder="Delivery Bed Price in Kenya (2026 Guide)" /></label>
          <div className="admin-job-row">
            <label>Slug
              <input
                name="slug"
                required
                defaultValue={values?.slug || ''}
                placeholder="delivery-bed-price-in-kenya"
                onBlur={(event) => {
                  if (!event.currentTarget.value) {
                    const title = (event.currentTarget.form?.elements.namedItem('title') as HTMLInputElement | null)?.value || ''
                    event.currentTarget.value = slugifyBlogTitle(title)
                  }
                }}
              />
            </label>
            <label>Category
              <select name="category" defaultValue={values?.category || 'Buying Guides & Prices in Kenya'}>
                {BLOG_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
          </div>
          <label>Meta title<input name="metaTitle" required minLength={12} defaultValue={values?.metaTitle || ''} /></label>
          <label>Meta description<textarea name="metaDescription" required minLength={40} maxLength={180} rows={3} defaultValue={values?.metaDescription || ''} /></label>
          <div className="admin-job-row">
            <label>Focus keyword<input name="focusKeyword" required defaultValue={values?.focusKeyword || ''} /></label>
            <label>Secondary keywords<input name="secondaryKeywords" required defaultValue={(values?.secondaryKeywords || []).join(', ')} placeholder="maternity bed, delivery couch" /></label>
          </div>
          <label>Tags<input name="tags" defaultValue={(values?.tags || []).join(', ')} /></label>
          <div className="admin-job-row">
            <label>Author<input name="authorName" required defaultValue={values?.authorName || COMPANY.name} /></label>
            <label>Role<input name="authorRole" required defaultValue={values?.authorRole || 'Sales & Biomedical Team'} /></label>
          </div>
          <div className="admin-job-row">
            <label>Published date<input type="date" name="publishedDate" required defaultValue={values?.publishedDate || new Date().toISOString().slice(0, 10)} /></label>
            <label>Featured image alt<input name="featuredImageAlt" required minLength={8} defaultValue={values?.featuredImageAlt || ''} /></label>
          </div>
          <label>Featured image
            <input type="file" name="cover" accept="image/*" />
            <input type="hidden" name="featuredImage" defaultValue={isUsableBlogImage(values?.featuredImage) ? values?.featuredImage : ''} />
          </label>
          <label>Body (Markdown)
            <textarea
              name="bodyMarkdown"
              required
              minLength={80}
              rows={16}
              defaultValue={values?.bodyMarkdown || ''}
              placeholder={'Answer the search query in the first paragraph.\n\n## First secondary keyword\n\nWrite the comparison here.\n\n| Product | Key spec | Price range | Availability |\n| --- | --- | --- | --- |\n| Example | Spec | Request a quote | Nairobi warehouse |\n\n## Second secondary keyword\n\nLink to a product page.'}
            />
          </label>
          <label>Main product
            <select name="productSlug" defaultValue={productSlug}>
              <option value="">Select a catalogue product</option>
              {products.map((product) => (
                <option key={product.slug} value={product.slug}>{product.name}</option>
              ))}
            </select>
          </label>
          <label>Related product slugs<input name="relatedProducts" required defaultValue={(values?.relatedProducts || []).join(', ')} placeholder="electric-obstetric-delivery-bed, hydraulic-delivery-couch-t710" /></label>
          <div className="admin-job-row">
            <label>Primary button label<input name="primaryLabel" required defaultValue={values?.primaryCTA?.label || ''} /></label>
            <label>Primary button link<input name="primaryLink" required defaultValue={values?.primaryCTA?.link || ''} placeholder="/product/..." /></label>
          </div>
          <div className="admin-job-row">
            <label>Quote button label<input name="secondaryLabel" required defaultValue={values?.secondaryCTA?.label || 'Request a quote in 2 mins'} /></label>
            <label>Quote button link<input name="secondaryLink" defaultValue={values?.secondaryCTA?.link || ''} /></label>
          </div>
          <label>WhatsApp button label<input name="whatsappLabel" defaultValue={values?.whatsappCTA?.label || 'Chat on WhatsApp for a quote'} /></label>
          <label>Related blog slugs<input name="relatedBlogs" defaultValue={(values?.relatedBlogs || []).join(', ')} /></label>
          {faqs.map((item, index) => (
            <div key={index} className="admin-job-row">
              <label>FAQ {index + 1}<input name={`faq_q_${index}`} defaultValue={item.q} minLength={index < 3 ? 8 : undefined} required={index < 3} /></label>
              <label>Answer<textarea name={`faq_a_${index}`} rows={2} defaultValue={item.a} minLength={index < 3 ? 12 : undefined} required={index < 3} /></label>
            </div>
          ))}
          <div className="admin-job-row">
            <label className="admin-check"><input type="checkbox" name="published" defaultChecked={values ? values.published !== false : true} /> Published</label>
            <label className="admin-check"><input type="checkbox" name="isFeatured" defaultChecked={Boolean(values?.isFeatured)} /> Featured on /blog</label>
            <label className="admin-check"><input type="checkbox" name="noindex" defaultChecked={Boolean(values?.noindex)} /> noindex</label>
          </div>
          <div className="admin-event-actions">
            <button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save post'}</button>
            {values?.storedId ? (
              <button type="button" className="button button-outline is-danger" onClick={remove}>Delete admin copy</button>
            ) : null}
          </div>
        </form>
      ) : null}
    </>
  )
}
