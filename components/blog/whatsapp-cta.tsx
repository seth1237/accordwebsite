import { blogWhatsAppHref } from '@/lib/blog-shared'

export function WhatsAppCTA({
  label,
  link,
  title,
  sticky = false,
  source,
}: {
  label: string
  link?: string
  title?: string
  sticky?: boolean
  source?: string
}) {
  const href = link || (title ? blogWhatsAppHref(title) : '#')
  return (
    <a
      href={href}
      className={sticky ? 'button blog-cta blog-cta-whatsapp blog-wa-sticky' : 'button blog-cta blog-cta-whatsapp'}
      data-blog-cta="whatsapp"
      data-blog-source={source}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </a>
  )
}
