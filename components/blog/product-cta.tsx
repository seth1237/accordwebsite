import Link from 'next/link'
import { COMPANY } from '@/lib/utils'

export function ProductCTA({
  label,
  link,
  variant = 'primary',
  source,
}: {
  label: string
  link: string
  variant?: 'primary' | 'quote' | 'whatsapp' | 'ghost'
  source?: string
}) {
  const className = `button blog-cta blog-cta-${variant}${variant === 'primary' || variant === 'quote' ? ' button-primary' : variant === 'ghost' ? ' button-outline' : ''}`
  const isWhatsApp = variant === 'whatsapp' || link.includes('wa.me')
  const isExternal = link.startsWith('http') || link.startsWith('mailto:') || link.startsWith('tel:')
  const props = {
    className,
    'data-blog-cta': variant,
    'data-blog-source': source || '',
  } as const

  if (isWhatsApp || isExternal) {
    return (
      <a href={link} className={props.className} data-blog-cta={variant} data-blog-source={source} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    )
  }

  const href = link.startsWith(COMPANY.url) ? link.slice(COMPANY.url.length) || '/' : link
  return (
    <Link href={href} className={props.className} data-blog-cta={variant} data-blog-source={source}>
      {label}
    </Link>
  )
}
