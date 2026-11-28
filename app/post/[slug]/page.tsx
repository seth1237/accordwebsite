import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { JsonLd } from '@/components/json-ld'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { getPostBySlug, newsPostHref } from '@/lib/news'
import { articleJsonLd, pageMetadata } from '@/lib/seo'
import { ROUTES } from '@/lib/routes'
import { COMPANY } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return { title: COMPANY.name, robots: { index: false, follow: true } }
  return pageMetadata({
    title: post.title,
    description: post.summary,
    path: newsPostHref(post),
    type: 'article',
  })
}

export default async function NewsPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()
  const path = newsPostHref(post)

  return (
    <main className="min-h-screen">
      <JsonLd data={articleJsonLd({
        title: post.title,
        description: post.summary,
        path,
        date: post.isoDate,
      })} />
      <SiteHeader />
      <article className="shell section about-page">
        <Breadcrumbs
          items={[
            HOME_CRUMB,
            { name: 'Insights', path: ROUTES.news },
            { name: post.title, path },
          ]}
        />
        <span className="kicker">{post.tag}</span>
        <h1 className="page-title">{post.title}</h1>
        <p className="hero-lede">{post.date} · {post.summary}</p>
        {post.body.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)}
        {post.steps?.length ? (
          <>
            <h2 className="section-subhead">{post.stepsHeading || 'Equipment list'}</h2>
            <ol className="insight-steps">
              {post.steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <p>{step.copy}</p>
                </li>
              ))}
            </ol>
          </>
        ) : null}
        {post.related?.length ? (
          <p className="insight-related">
            {post.related.map((item, index) => (
              <span key={item.href}>
                {index > 0 ? ' · ' : null}
                <Link href={item.href}>{item.label}</Link>
              </span>
            ))}
          </p>
        ) : null}
      </article>
      <SiteFooter />
    </main>
  )
}
