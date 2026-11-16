import Link from 'next/link'
import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { newsPostHref, newsPosts } from '@/lib/news'
import { pageMetadata } from '@/lib/seo'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = pageMetadata({
  title: 'Insights | Medical Equipment Notes from Kenya',
  description:
    'Notes from Accord Medical Supplies on laboratory analysers, maternity equipment, theatre setup and hospital projects in Kenya.',
  path: ROUTES.news,
})

export default function NewsPage() {
  const posts = [...newsPosts].sort((a, b) => b.isoDate.localeCompare(a.isoDate))
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="shell section">
        <Breadcrumbs items={[HOME_CRUMB, { name: 'Insights', path: ROUTES.news }]} />
        <span className="kicker">Insights</span>
        <h1 className="page-title">Equipment <em>notes.</em></h1>
        <p className="hero-lede">
          Practical notes on analysers, maternity equipment, theatre setup and installations for Kenyan hospitals and clinics.
        </p>
        <div className="job-grid">
          {posts.map((post) => (
            <article key={post.slug} className="job-card">
              <div className="job-card-body">
                <span className="job-meta">{post.date} · {post.tag}</span>
                <h3><Link href={newsPostHref(post)}>{post.title}</Link></h3>
                <p>{post.summary}</p>
                <div className="job-card-actions">
                  <Link className="button button-primary job-details-btn" href={newsPostHref(post)}>Read note</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}
