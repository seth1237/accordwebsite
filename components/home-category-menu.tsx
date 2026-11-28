import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { categoryHref, type NavCategory } from '@/lib/catalog'
import { ROUTES } from '@/lib/routes'

export function HomeCategoryMenu({ categories }: { categories: NavCategory[] }) {
  return (
    <details className="home-cats">
      <summary>
        <span>Categories</span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <nav className="home-cats-list" aria-label="Product categories">
        <Link href={ROUTES.products}>All products</Link>
        {categories.map((category) => (
          <Link key={category.id} href={categoryHref(category)}>
            {category.name}
          </Link>
        ))}
      </nav>
    </details>
  )
}
