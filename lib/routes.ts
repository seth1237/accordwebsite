export const ROUTES = {
  home: '/',
  about: '/about.html',
  products: '/products',
  projects: '/projects',
  jobs: '/jobs',
  jobsApply: '/jobs/apply',
  news: '/blog',
  blog: '/blog',
  contact: '/get-in-touch/contact',
  cart: '/customer-request/get-quote',
  quote: '/customer-request/get-quote',
  privacy: '/privacy-policy.html',
  terms: '/terms-conditions.html',
  checkout: '/checkout',
  account: '/account',
  accountLogin: '/account/login',
  accountRegister: '/account/register',
  events: '/events',
  offers: '/offers',
  manufacturers: '/manufacturers',
  manufacturersApply: '/manufacturers/apply',
  biomedical: '/biomedical-engineering-services.html',
} as const

export function vacancyHref(slug: string) {
  return `/vacancy/${slug}`
}

export function projectHref(slug: string) {
  return `/project/${slug}`
}
