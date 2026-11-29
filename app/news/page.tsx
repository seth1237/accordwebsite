import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/routes'

export default function NewsPage() {
  redirect(ROUTES.blog)
}
