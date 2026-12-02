import type { BlogFaq } from '@/lib/blog-shared'

export function FAQSection({ items }: { items: BlogFaq[] }) {
  if (!items.length) return null
  return (
    <section className="blog-faq" aria-labelledby="blog-faq-heading">
      <h2 id="blog-faq-heading">Frequently asked questions</h2>
      {items.map((item) => (
        <details key={item.q} className="blog-faq-item">
          <summary>{item.q}</summary>
          <p>{item.a}</p>
        </details>
      ))}
    </section>
  )
}
