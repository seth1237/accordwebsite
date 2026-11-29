import type { MetadataRoute } from 'next'
import { COMPANY } from '@/lib/utils'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/blog/', '/api/media/'],
        disallow: [
          '/admin',
          '/admin/',
          '/api/',
          '/account/login',
          '/manufacturer/dashboard',
          '/manufacturers/apply',
        ],
      },
    ],
    sitemap: `${COMPANY.url}/sitemap.xml`,
    host: COMPANY.url,
  }
}
