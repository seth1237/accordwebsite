import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { ROUTES } from '@/lib/routes'
import { pageMetadata } from '@/lib/seo'
import { COMPANY } from '@/lib/utils'

export const metadata: Metadata = pageMetadata({
  title: 'Terms of use | Accord Medical Supplies',
  description: 'Website terms for Accord Medical Supplies Ltd, a medical equipment supplier in Kenya.',
  path: ROUTES.terms,
  absoluteTitle: true,
})

export default function TermsPage() {
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="shell section about-page">
        <Breadcrumbs items={[HOME_CRUMB, { name: 'Terms', path: ROUTES.terms }]} />
        <span className="kicker">Website terms</span>
        <h1 className="page-title">Terms of use</h1>
        <p>
          This website is published by {COMPANY.name} to describe medical equipment, laboratory supplies and related
          services available in Kenya. Catalogue details, prices and stock can change. A quote or order confirmation
          is the commercial offer.
        </p>
        <p>
          Do not rely on the website alone for clinical decisions. Installation, warranty and after-sales terms are
          set out in the quote or supply contract. Questions:{' '}
          <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
        </p>
        <p>
          Personal data is described in the <a href={ROUTES.privacy}>privacy notice</a>.
        </p>
      </section>
      <SiteFooter />
    </main>
  )
}
