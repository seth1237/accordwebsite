import type { MetadataRoute } from 'next'
import { COMPANY } from '@/lib/utils'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/media/'],
        disallow: [
          '/admin',
          '/admin/',
          '/api/',
          '/manufacturer/dashboard',
        ],
      },
    ],
    sitemap: `${COMPANY.url}/sitemap.xml`,
    host: COMPANY.url,
  }
}
