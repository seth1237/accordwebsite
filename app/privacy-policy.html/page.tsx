import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Breadcrumbs, HOME_CRUMB } from '@/components/breadcrumbs'
import { ROUTES } from '@/lib/routes'
import { pageMetadata } from '@/lib/seo'
import { COMPANY } from '@/lib/utils'

export const metadata: Metadata = pageMetadata({
  title: 'Privacy notice | Accord Medical Supplies',
  description:
    'How Accord Medical Supplies collects and uses website data, including anonymous analytics and quotes, under Kenya’s Data Protection Act, 2019.',
  path: ROUTES.privacy,
  absoluteTitle: true,
})

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="shell section about-page">
        <Breadcrumbs items={[HOME_CRUMB, { name: 'Privacy', path: ROUTES.privacy }]} />
        <span className="kicker">Data protection</span>
        <h1 className="page-title">Privacy notice</h1>
        <p>
          {COMPANY.name} collects limited information so we can supply medical equipment, respond to quotes, and
          understand which Kenyan counties use the catalogue. This notice covers the public website.
        </p>
        <h2>What we collect</h2>
        <p>
          Quote and account forms may include a facility name, phone number, and the products requested. Website
          analytics store an anonymous first-party visitor identifier, a session identifier, page paths, product
          identifiers, search terms, device type, and an estimated Kenyan county from IP geolocation. We do not
          request GPS permission and we do not use browser fingerprinting.
        </p>
        <h2>What we do not collect</h2>
        <p>
          We do not keep raw IP addresses as a lasting visitor record. Analytics tables do not store passwords,
          payment details, checkout form contents, or identity documents.
        </p>
        <h2>Shipping, returns and data requests</h2>
        <p>
          Equipment shipping, returns and warranty handling are agreed on each quote. To ask what personal data we
          hold, or to request deletion of an account or quote record, email{' '}
          <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
        </p>
        <h2>Lawful basis and retention</h2>
        <p>
          Sales enquiries are processed to take steps at your request before a contract. Analytics are processed for
          legitimate interest in understanding website use across Kenya, in line with the Data Protection Act, 2019.
          Session and event records are kept for up to 24 months, then deleted.
        </p>
      </section>
      <SiteFooter />
    </main>
  )
}
