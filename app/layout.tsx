import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { JsonLd } from '@/components/json-ld'
import { AppProviders } from '@/components/app-providers'
import { Metricool } from '@/components/metricool'
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, organizationJsonLd } from '@/lib/seo'
import { isSeasonalLogoActive } from '@/lib/site-logo'
import { TWITTER_HANDLE } from '@/lib/socials'
import { COMPANY } from '@/lib/utils'

export async function generateMetadata(): Promise<Metadata> {
  const logo = COMPANY.logo
  const seasonal = isSeasonalLogoActive()
  return {
    metadataBase: new URL(COMPANY.url),
    title: {
      default: DEFAULT_TITLE,
      template: `%s | ${COMPANY.name}`,
    },
    description: DEFAULT_DESCRIPTION,
    applicationName: COMPANY.name,
    authors: [{ name: COMPANY.name, url: COMPANY.url }],
    creator: COMPANY.name,
    publisher: COMPANY.name,
    category: 'medical equipment',
    icons: {
      icon: '/icon.png',
      shortcut: '/icon.png',
      apple: logo,
    },
    openGraph: {
      type: 'website',
      locale: 'en_KE',
      url: COMPANY.url,
      siteName: COMPANY.name,
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      images: [{ url: logo, width: seasonal ? 300 : 1024, height: seasonal ? 100 : 341, alt: COMPANY.name }],
    },
    twitter: {
      card: 'summary_large_image',
      site: `@${TWITTER_HANDLE}`,
      creator: `@${TWITTER_HANDLE}`,
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      images: [logo],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
    verification: {
      google: 'uQJ8v3Kx3C3lP22ordS-V4NNW8oKcvFlDDSeNIfAeBM',
    },
  }
}

export const viewport: Viewport = { colorScheme: 'light', themeColor: '#0b1220' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-KE" className="bg-background">
      <body className="antialiased">
        <JsonLd data={organizationJsonLd()} />
        <AppProviders>
          {children}
          {process.env.NODE_ENV === 'production' && (
            <>
              <Analytics />
              <Metricool />
            </>
          )}
        </AppProviders>
      </body>
    </html>
  )
}
