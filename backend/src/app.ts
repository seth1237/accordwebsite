import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { ADMIN_COOKIE, CUSTOMER_COOKIE, adminCookieOptions, authenticateAdmin, createAdminSessionValue, createCustomerSessionValue, customerCookieOptions, parseAdminSessionValue, parseCustomerSessionValue, setAdminPanelPassword } from '../../lib/auth-core'
import { slugifyName } from '../../lib/catalog'
import { createCatalogCategory, createCatalogProduct, deleteCatalogProduct, getCatalog, getCatalogProduct, getPriceVisibility, importProductsFromCsv, updateCatalogProduct } from '../../lib/catalog-data'
import { csvIds } from '../../lib/content'
import { isOfferLive, parseOfferProductPrices } from '../../lib/offers'
import { parseSeo } from '../../lib/seo-fields'
import { excerptFromBody, parseEventBody } from '../../lib/event-body'
import { prepareStoredImage } from '../../lib/image-convert'
import {
  catalogueAnalytics,
  createCatalogue,
  createCompanyProfilePage,
  createEvent,
  createInstallation,
  createManufacturer,
  createOffer,
  createRedirect,
  deleteCatalogue,
  deleteCompanyProfilePage,
  deleteEvent,
  deleteInstallation,
  deleteOffer,
  deleteRedirect,
  getCatalogueById,
  getCompanyProfilePageById,
  getEventById,
  getEventBySlug,
  getEventEngagement,
  getOfferEventStats,
  listOfferEvents,
  recordOfferEvent,
  addEventComment,
  toggleEventLike,
  getInstallationById,
  getInstallationBySlug,
  getManufacturerByToken,
  getOfferById,
  getOfferBySlug,
  getRedirectById,
  listCatalogues,
  listCompanyProfilePages,
  listEvents,
  listInstallations,
  listManufacturers,
  listOffers,
  listRedirects,
  recordCatalogueDownload,
  replaceCompanyProfileFromPdf,
  resolveRedirect,
  updateCompanyProfilePage,
  updateEvent,
  updateInstallation,
  updateManufacturer,
  updateOffer,
  updateRedirect,
} from '../../lib/content-data'
import {
  addProductImage,
  createContactMessage,
  createJob,
  deleteJob,
  getCategoryPerformance,
  getJobById,
  getJobBySlug,
  getSiteSettings,
  getSearchReport,
  getVisitorReport,
  getVisitorStats,
  listJobs,
  listSearchExport,
  recordProductCart,
  recordProductClick,
  recordProductShare,
  recordSearchEvent,
  recordSiteVisit,
  removeProductImage,
  setProductImageInstallation,
  updateJob,
  updateProductDetails,
  updateSiteSettings,
} from '../../lib/mongodb'
import { emptySearchReport, parsePeriod as parseSearchPeriod, searchReportToExcelXml } from '../../lib/search-analytics'
import { emptyVisitorReport, parsePeriod } from '../../lib/visitor-report'
import {
  isMysqlConfigured,
  isMysqlConnectError,
  isStoreConfigured,
  mysqlAddProductImage,
  mysqlDeleteFile,
  mysqlGetCatalogueFile,
  mysqlGetFile,
} from '../../lib/mysql'
import { catalogImportStatus, importCatalogBatch } from '../../lib/catalog-import'
import { PRODUCT_CSV_TEMPLATE, productsToExcelXml } from '../../lib/product-csv'
import { deleteCloudinaryImage, isCloudinaryConfigured, uploadProductImage } from '../../lib/cloudinary'
import { createERPQuote } from '../../lib/erp'
import { COMPANY } from '../../lib/utils'
import {
  createJobApplication,
  deleteJobApplication,
  getJobApplicationCv,
  listJobApplications,
  updateJobApplicationStatus,
} from '../../lib/job-applications'
import { formChecked, formText, uploadFormCv, uploadFormDocument, uploadFormImage } from './forms'
import {
  applyMpesaCallback,
  listCheckoutOrders,
  refreshCheckoutOrder,
  replaceProductCheckout,
  startCheckout,
} from '../../lib/checkout-data'
import { getCustomerAccount, listAccountOrders, listAccountInterest, listAccountPurchases, listClientInterestBoard, loginCustomer, recordCustomerInterest, registerCustomer } from '../../lib/account-data'
import { parseAnalyticsRange } from '../../lib/kenya-analytics'
import { kenyaAnalyticsOverview, kenyaCountyCompare, kenyaCountyDetail, kenyaOverviewCsv, recordKenyaAnalytics } from '../../lib/kenya-analytics-data'
import { clientIpFromHeaders } from '../../lib/kenya-geo'

const CORS_ORIGINS = new Set([
  'https://accordmedical.co.ke',
  'https://www.accordmedical.co.ke',
  'https://accordwebsite.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
])

function allowedCorsOrigin(origin: string) {
  if (!origin) return origin
  const normalized = origin.replace(/\/$/, '')
  if (CORS_ORIGINS.has(normalized)) return origin
  try {
    const { hostname } = new URL(origin)
    if (hostname === 'localhost' || hostname === '127.0.0.1') return origin
  } catch {}
  return ''
}

const app = new Hono()

app.use('*', bodyLimit({ maxSize: 50 * 1024 * 1024 }))
app.use('*', cors({
  origin: (origin) => allowedCorsOrigin(origin || ''),
  credentials: true,
  allowHeaders: ['Content-Type', 'Cookie', 'x-import-key'],
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
}))

app.onError((error, c) => {
  if (isMysqlConnectError(error)) {
    return c.json({ success: false, message: error.message }, 503)
  }
  console.error(error)
  return c.json({ success: false, message: error instanceof Error ? error.message : 'Server error' }, 500)
})

function json(c: { json: (data: unknown, status?: number) => Response }, data: unknown, status = 200) {
  return c.json(data, status)
}

function sessionFrom(c: { req: { header: (name: string) => string | undefined } }) {
  const header = c.req.header('cookie') || ''
  const match = header.match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`))
  return parseAdminSessionValue(match?.[1] || getCookie(c as never, ADMIN_COOKIE))
}

function requireAdmin(c: Parameters<typeof sessionFrom>[0]) {
  const session = sessionFrom(c)
  if (!session) return { error: { success: false, message: 'Sign in required' }, status: 401 as const }
  if (!isStoreConfigured()) return { error: { success: false, message: 'Database is not configured' }, status: 503 as const }
  return { session }
}

function customerSessionFrom(c: { req: { header: (name: string) => string | undefined } }) {
  const header = c.req.header('cookie') || ''
  const match = header.match(new RegExp(`(?:^|;\\s*)${CUSTOMER_COOKIE}=([^;]+)`))
  return parseCustomerSessionValue(match?.[1] || getCookie(c as never, CUSTOMER_COOKIE))
}

function requireCustomer(c: Parameters<typeof customerSessionFrom>[0]) {
  const session = customerSessionFrom(c)
  if (!session) return { error: { success: false, message: 'Sign in required' }, status: 401 as const }
  return { session }
}

function writeCustomerSession(c: Parameters<typeof setCookie>[0], customer: { id: string; phone: string; name: string }) {
  setCookie(c, CUSTOMER_COOKIE, createCustomerSessionValue(customer), customerCookieOptions())
}

function textValue(value: unknown, max = 200) {
  return String(value || '').trim().slice(0, max)
}

function databaseErrorMessage(error: unknown) {
  const code = (error as { code?: string }).code || ''
  if (code === 'ETIMEDOUT' || code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
    const host = process.env.MYSQL_HOST || 'MYSQL_HOST'
    const port = process.env.MYSQL_PORT || '3306'
    return `Cannot reach MySQL at ${host}:${port} (${code}). Allow this computer in cPanel Remote MySQL, then try again.`
  }
  return error instanceof Error && error.message ? error.message : 'Database request failed'
}

app.get('/health', (c) => c.json({ ok: true, service: 'accord-backend' }))

const BOOTSTRAP_TTL_MS = 15_000
let bootstrapMemo: { at: number; payload: Record<string, unknown> } | null = null
let bootstrapInflight: Promise<Record<string, unknown>> | null = null

function invalidatePublicCatalog() {
  bootstrapMemo = null
  bootstrapInflight = null
}

async function loadBootstrap() {
  const catalog = await getCatalog().catch(() => ({ products: [], categories: [] }))
  const [showPrices, jobs, offers] = await Promise.all([
    getPriceVisibility().catch(() => true),
    listJobs(true).catch(() => []),
    listOffers(true).catch(() => []),
  ])
  return {
    success: true,
    catalog,
    showPrices: showPrices !== false,
    jobCount: jobs.length,
    offer: offers[0] || null,
    headerOffers: offers.filter((offer) => offer.showHeader),
  }
}

app.get('/api/site/bootstrap', async (c) => {
  if (bootstrapMemo && Date.now() - bootstrapMemo.at < BOOTSTRAP_TTL_MS) {
    return c.json(bootstrapMemo.payload)
  }
  if (!bootstrapInflight) {
    bootstrapInflight = loadBootstrap()
      .then((payload) => {
        const catalog = payload.catalog as { products?: unknown[] } | undefined
        if (catalog?.products?.length) bootstrapMemo = { at: Date.now(), payload }
        return payload
      })
      .finally(() => {
        bootstrapInflight = null
      })
  }
  return c.json(await bootstrapInflight)
})

app.get('/api/catalog', async (c) => {
  const slug = c.req.query('category') || c.req.query('categoryIds')
  const categoryIds = slug?.split(',').filter(Boolean)
  const catalog = await getCatalog(categoryIds)
  return c.json({ success: true, catalog })
})

app.get('/api/products', async (c) => {
  const slug = c.req.query('category') || c.req.query('categoryIds')
  const categoryIds = slug?.split(',').filter(Boolean)
  try {
    const catalog = await getCatalog(categoryIds)
    return c.json({ success: true, status: 'success', total: catalog.products.length, data: catalog.products })
  } catch (error) {
    return c.json({ success: false, status: 'error', message: error instanceof Error ? error.message : 'Product fetch failed' }, 502)
  }
})

app.get('/api/products/:slug', async (c) => {
  try {
    const product = await getCatalogProduct(c.req.param('slug'))
    if (!product) return c.json({ success: false, status: 'error', message: 'Product not found' }, 404)
    return c.json({ success: true, status: 'success', data: product })
  } catch (error) {
    return c.json({ success: false, status: 'error', message: error instanceof Error ? error.message : 'Product fetch failed' }, 502)
  }
})

app.get('/api/categories', async (c) => {
  const catalog = await getCatalog()
  const data = catalog.categories.map((category) => ({ name: category.name, slug: category.slug, count: category.count }))
  return c.json({ success: true, status: 'success', total: data.length, data })
})

app.get('/api/categories/:slug', async (c) => {
  const slug = c.req.param('slug')
  const catalog = await getCatalog()
  const category = catalog.categories.find((item) => item.slug === slug)
  const products = catalog.products.filter((product) => product.categoryId === slug)
  if (!category && !products.length) return c.json({ success: false, status: 'error', message: 'Category not found' }, 404)
  return c.json({
    success: true,
    status: 'success',
    name: category?.name || products[0]?.categoryName || slug,
    slug,
    count: products.length,
    data: products,
  })
})

app.get('/api/jobs', async (c) => c.json({ success: true, data: await listJobs(true).catch(() => []) }))
app.post('/api/jobs/apply', async (c) => {
  const form = await c.req.formData()
  try {
    const cv = await uploadFormCv(form.get('cv'))
    if (!cv) return c.json({ success: false, message: 'Upload your CV' }, 400)
    const data = await createJobApplication({
      fullName: formText(form, 'fullName'),
      email: formText(form, 'email'),
      phone: formText(form, 'phone'),
      department: formText(form, 'department'),
      workingTerms: formText(form, 'workingTerms'),
      notes: formText(form, 'notes'),
      cv,
    })
    try {
      const { notifyJobApplication } = await import('../../lib/mail')
      await notifyJobApplication({
        fullName: formText(form, 'fullName'),
        email: formText(form, 'email'),
        phone: formText(form, 'phone'),
        department: formText(form, 'department'),
        workingTerms: formText(form, 'workingTerms'),
        notes: formText(form, 'notes'),
        cv: cv ? { filename: cv.filename, content: cv.buffer, contentType: cv.mime } : null,
      })
    } catch (error) {
      console.error('[mail] job application email failed', error instanceof Error ? error.message : error)
    }
    return c.json({ success: true, data: { id: data?._id } })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Could not send your application right now. Please try again shortly.' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not submit application' }, 400)
  }
})
app.get('/api/jobs/:slug', async (c) => {
  const job = await getJobBySlug(c.req.param('slug'))
  if (!job) return c.json({ success: false, message: 'Job not found' }, 404)
  return c.json({ success: true, data: job })
})
app.get('/api/offers', async (c) => c.json({ success: true, data: await listOffers(true).catch(() => []) }))
app.get('/api/offers/:slug', async (c) => {
  const item = await getOfferBySlug(c.req.param('slug')).catch(() => null)
  if (!item || !isOfferLive(item)) return c.json({ success: false, message: 'Offer not found' }, 404)
  return c.json({ success: true, data: item })
})
app.get('/api/events', async (c) => c.json({ success: true, data: await listEvents(true).catch(() => []) }))
app.get('/api/events/:slug', async (c) => {
  const item = await getEventBySlug(c.req.param('slug'))
  if (!item || !item.published) return c.json({ success: false, message: 'Event not found' }, 404)
  return c.json({ success: true, data: item })
})
app.get('/api/events/:slug/engagement', async (c) => {
  try {
    const data = await getEventEngagement(c.req.param('slug'), textValue(c.req.query('visitorId'), 64))
    if (!data) return c.json({ success: false, message: 'Event not found' }, 404)
    return c.json({ success: true, data })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true, data: { likes: 0, liked: false, comments: [] } })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load comments' }, 500)
  }
})
app.post('/api/events/:slug/like', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const data = await toggleEventLike(c.req.param('slug'), textValue(body.visitorId, 64))
    if (!data) return c.json({ success: false, message: 'Event not found' }, 404)
    return c.json({ success: true, data })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Likes are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not save like' }, 500)
  }
})
app.post('/api/events/:slug/comments', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const data = await addEventComment({
      slug: c.req.param('slug'),
      visitorId: textValue(body.visitorId, 64),
      name: textValue(body.name, 80),
      body: textValue(body.body || body.comment, 1000),
      honeypot: textValue(body.website, 120),
    })
    if (!data) return c.json({ success: false, message: 'Event not found' }, 404)
    return c.json({ success: true, data })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Comments are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not post comment' }, 400)
  }
})
app.get('/api/installations', async (c) => c.json({ success: true, data: await listInstallations(true).catch(() => []) }))
app.get('/api/installations/:slug', async (c) => {
  const item = await getInstallationBySlug(c.req.param('slug'))
  if (!item) return c.json({ success: false, message: 'Project not found' }, 404)
  return c.json({ success: true, data: item })
})
app.get('/api/company-profile', async (c) => c.json({ success: true, data: await listCompanyProfilePages(true).catch(() => []) }))
app.get('/api/catalogues', async (c) => c.json({ success: true, data: await listCatalogues().catch(() => []) }))
app.get('/api/settings/prices', async (c) => c.json({ success: true, showPrices: await getPriceVisibility() }))

app.get('/api/redirects/lookup', async (c) => {
  const from = c.req.query('from') || ''
  if (!from || from === '/' || from === '/json' || from.startsWith('/json/')) {
    return c.json({ success: false }, 404)
  }
  const match = await resolveRedirect(from).catch(() => null)
  if (!match) return c.json({ success: false }, 404)
  return c.json({ success: true, to: match.to, status: match.status })
})

app.get('/api/media/file/:id', async (c) => {
  try {
    const file = await mysqlGetFile(c.req.param('id'))
    if (!file) return c.json({ success: false, message: 'File not found' }, 404)
    let body = file.data
    let mime = file.mime || 'application/octet-stream'
    const width = Number(c.req.query('w') || 0)
    if (width >= 160 && width <= 1600 && String(mime).startsWith('image/') && mime !== 'image/svg+xml') {
      const { imageToWebp } = await import('../../lib/image-convert')
      body = await imageToWebp(Buffer.from(file.data), width)
      mime = 'image/webp'
    }
    return new Response(new Uint8Array(body), {
      headers: {
        'Content-Type': mime,
        'Content-Length': String(body.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        Vary: 'Accept',
      },
    })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.body(null, 503)
    throw error
  }
})

app.get('/api/catalogues/:id/download', async (c) => {
  const id = c.req.param('id')
  const existing = await getCatalogueById(id)
  if (!existing) return c.json({ success: false, message: 'Catalogue not found' }, 404)
  await recordCatalogueDownload({
    catalogueId: id,
    productId: c.req.query('productId') || existing.erpProductId,
    ip: c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || c.req.header('x-real-ip') || '',
    referrer: c.req.header('referer') || '',
  }).catch(() => null)
  const filename = `${slugifyName(existing.productName || existing.title) || 'catalogue'}.pdf`
  if (isMysqlConfigured()) {
    const file = await mysqlGetCatalogueFile(id)
    if (!file) return c.json({ success: false, message: 'Catalogue file is unavailable' }, 404)
    return new Response(new Uint8Array(file.data), {
      headers: {
        'Content-Type': file.mime || 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
      },
    })
  }
  const remote = await fetch(existing.file.secureUrl)
  if (!remote.ok || !remote.body) return c.json({ success: false, message: 'Catalogue file is unavailable' }, 502)
  return new Response(remote.body, {
    headers: {
      'Content-Type': remote.headers.get('content-type') || 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  })
})

app.post('/api/products/click', async (c) => {
  try {
    const body = await c.req.json()
    const erpProductId = textValue(body.productId || body.erpProductId, 80)
    if (!erpProductId) return c.json({ success: false, message: 'productId is required' }, 400)
    await recordProductClick({
      erpProductId,
      productName: textValue(body.productName, 200),
      categoryId: textValue(body.categoryId, 80),
      categoryName: textValue(body.categoryName, 200),
      fromProductId: textValue(body.fromProductId, 80) || undefined,
    })
    const session = customerSessionFrom(c)
    if (session) {
      await recordCustomerInterest({
        customerId: session.id,
        productId: erpProductId,
        productName: textValue(body.productName, 200),
        categoryId: textValue(body.categoryId, 80),
        categoryName: textValue(body.categoryName, 200),
        kind: 'click',
      }).catch(() => null)
    }
    return c.json({ success: true })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record click' }, 500)
  }
})

app.post('/api/offers/event', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const eventType = textValue(body.type || body.eventType, 20)
    if (eventType !== 'click' && eventType !== 'whatsapp') {
      return c.json({ success: false, message: 'type must be click or whatsapp' }, 400)
    }
    const productId = textValue(body.productId, 80)
    if (!productId) return c.json({ success: false, message: 'productId is required' }, 400)
    await recordOfferEvent({
      offerId: textValue(body.offerId, 64),
      productId,
      productName: textValue(body.productName, 200),
      eventType,
      path: textValue(body.path, 255),
      visitorId: textValue(body.visitorId, 64),
    })
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record offer event' }, 500)
  }
})

app.post('/api/products/share', async (c) => {
  try {
    const body = await c.req.json()
    const erpProductId = textValue(body.productId || body.erpProductId, 80)
    if (!erpProductId) return c.json({ success: false, message: 'productId is required' }, 400)
    await recordProductShare({
      erpProductId,
      productName: textValue(body.productName, 200),
      categoryId: textValue(body.categoryId, 80),
      categoryName: textValue(body.categoryName, 200),
    })
    return c.json({ success: true })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record share' }, 500)
  }
})

app.post('/api/products/cart', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const erpProductId = textValue(body.productId || body.erpProductId, 80)
    if (!erpProductId) return c.json({ success: false, message: 'productId is required' }, 400)
    await recordProductCart({
      erpProductId,
      productName: textValue(body.productName, 200),
      categoryId: textValue(body.categoryId, 80),
      categoryName: textValue(body.categoryName, 200),
    })
    const session = customerSessionFrom(c)
    if (session) {
      await recordCustomerInterest({
        customerId: session.id,
        productId: erpProductId,
        productName: textValue(body.productName, 200),
        categoryId: textValue(body.categoryId, 80),
        categoryName: textValue(body.categoryName, 200),
        kind: 'cart',
      }).catch(() => null)
    }
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record cart add' }, 500)
  }
})

app.post('/api/analytics/visit', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    await recordSiteVisit({
      visitorId: textValue(body.visitorId, 64),
      path: textValue(body.path, 255),
    })
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record visit' }, 500)
  }
})

app.post('/api/analytics/session', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({})) as Record<string, unknown>
    const ip = clientIpFromHeaders({ get: (name) => c.req.header(name) || null })
    await recordKenyaAnalytics({
      ip,
      userAgent: c.req.header('user-agent') || '',
      visitorId: textValue(body.visitorId, 64),
      sessionId: textValue(body.sessionId, 64),
      referrer: textValue(body.referrer, 255),
      landingPath: textValue(body.landingPath, 255),
      pageview: body.pageview && typeof body.pageview === 'object' ? body.pageview as Record<string, unknown> : undefined,
      events: Array.isArray(body.events) ? body.events as Array<Record<string, unknown>> : [],
    })
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record session' }, 500)
  }
})

app.post('/api/analytics/events', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({})) as Record<string, unknown>
    const ip = clientIpFromHeaders({ get: (name) => c.req.header(name) || null })
    await recordKenyaAnalytics({
      ip,
      userAgent: c.req.header('user-agent') || '',
      visitorId: textValue(body.visitorId, 64),
      sessionId: textValue(body.sessionId, 64),
      referrer: textValue(body.referrer, 255),
      landingPath: textValue(body.landingPath, 255),
      events: Array.isArray(body.events) ? body.events as Array<Record<string, unknown>> : [],
    })
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record events' }, 500)
  }
})

app.post('/api/analytics/pageview', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({})) as Record<string, unknown>
    const ip = clientIpFromHeaders({ get: (name) => c.req.header(name) || null })
    await recordKenyaAnalytics({
      ip,
      userAgent: c.req.header('user-agent') || '',
      visitorId: textValue(body.visitorId, 64),
      sessionId: textValue(body.sessionId, 64),
      referrer: textValue(body.referrer, 255),
      landingPath: textValue(body.path || body.landingPath, 255),
      pageview: body,
    })
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record page view' }, 500)
  }
})

app.post('/api/analytics/search', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const triggerRaw = textValue(body.trigger, 32)
    await recordSearchEvent({
      query: textValue(body.query, 120),
      resultCount: Number(body.resultCount) || 0,
      catalogReady: body.catalogReady !== false,
      trigger: triggerRaw === 'blur' || triggerRaw === 'pagehide' || triggerRaw === 'submit' || triggerRaw === 'result'
        ? triggerRaw
        : 'idle',
      path: textValue(body.path, 255),
      visitorId: textValue(body.visitorId, 64),
      sessionId: textValue(body.sessionId, 64),
      productId: textValue(body.productId, 64),
    })
    return c.json({ success: true })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not record search' }, 500)
  }
})

app.post('/api/checkout', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const items = Array.isArray(body.items) ? body.items : []
    const session = customerSessionFrom(c)
    const data = await startCheckout({
      name: textValue(body.name, 120),
      phone: textValue(body.phone, 32),
      email: textValue(body.email, 191),
      location: textValue(body.location, 191),
      items,
      customerId: session?.id,
    })
    return c.json({ success: true, data })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not start checkout' }, 400)
  }
})

app.get('/api/checkout/:id', async (c) => {
  try {
    const data = await refreshCheckoutOrder(c.req.param('id'))
    if (!data) return c.json({ success: false, message: 'Order not found' }, 404)
    return c.json({ success: true, data })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not check payment' }, 400)
  }
})

app.post('/api/checkout/mpesa/callback', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  await applyMpesaCallback(body).catch(() => null)
  return c.json({ ResultCode: 0, ResultDesc: 'Accepted' })
})

app.post('/api/account/register', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const customer = await registerCustomer({
      name: textValue(body.name, 120),
      facilityName: textValue(body.facilityName || body.facility, 120),
      phone: textValue(body.phone, 32),
      location: textValue(body.location, 120),
    })
    writeCustomerSession(c, customer)
    return c.json({ success: true, data: customer })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.post('/api/account/login', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}))
    const customer = await loginCustomer(body.phone)
    writeCustomerSession(c, customer)
    return c.json({ success: true, data: customer })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.post('/api/account/logout', (c) => {
  deleteCookie(c, CUSTOMER_COOKIE, { path: '/' })
  return c.json({ success: true })
})

app.get('/api/account/me', async (c) => {
  const auth = requireCustomer(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const customer = await getCustomerAccount(auth.session.id)
    if (!customer) return c.json({ success: false, message: 'Account not found' }, 404)
    writeCustomerSession(c, customer)
    return c.json({ success: true, data: customer })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.get('/api/account/orders', async (c) => {
  const auth = requireCustomer(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const customer = await getCustomerAccount(auth.session.id)
    if (!customer) return c.json({ success: false, message: 'Account not found' }, 404)
    writeCustomerSession(c, customer)
    const [orders, viewed, bought] = await Promise.all([
      listAccountOrders({ customerId: customer.id, phone: customer.phone }),
      listAccountInterest(customer.id),
      listAccountPurchases({ customerId: customer.id, phone: customer.phone }),
    ])
    return c.json({ success: true, data: { account: customer, orders, viewed, bought } })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.post('/api/contact', async (c) => {
  if (!isStoreConfigured()) return c.json({ success: false, message: 'Contact inbox is not configured' }, 503)
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      email: z.string().trim().email(),
      phone: z.string().trim().min(7).max(40),
      location: z.string().trim().max(160).optional(),
      message: z.string().trim().min(10).max(2000),
    })
    const body = schema.parse(await c.req.json())
    await createContactMessage({
      name: body.name,
      email: body.email,
      phone: body.phone,
      location: body.location || '',
      message: body.message,
    })
    return c.json({ success: true })
  } catch {
    return c.json({ success: false, message: 'Please check the form and try again' }, 400)
  }
})

app.post('/api/quote-requests', async (c) => {
  try {
    const body = await c.req.json()
    if (!body.clientName || !body.clientNumber || !body.clientLocation || !Array.isArray(body.items) || !body.items.length) {
      return c.json({ success: false, message: 'clientName, clientNumber, clientLocation and items are required' }, 400)
    }
    return c.json(await createERPQuote(body))
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Quote request failed' }, 502)
  }
})

app.post('/api/auth/login', async (c) => {
  try {
    const schema = z.object({
      email: z.string().trim().min(1).max(191),
      password: z.string().min(1),
    })
    const body = schema.parse(await c.req.json())
    const admin = await authenticateAdmin(body.email, body.password)
    if (!admin) return c.json({ success: false, message: 'Invalid username or password' }, 401)
    setCookie(c, ADMIN_COOKIE, createAdminSessionValue(admin.email), adminCookieOptions())
    return c.json({ success: true, email: admin.email, name: admin.name })
  } catch {
    return c.json({ success: false, message: 'Could not sign in' }, 500)
  }
})

app.post('/api/auth/logout', (c) => {
  deleteCookie(c, ADMIN_COOKIE, { path: '/' })
  return c.json({ success: true })
})

app.get('/api/auth/me', (c) => {
  const session = sessionFrom(c)
  if (!session) return c.json({ success: false }, 401)
  return c.json({ success: true, email: session.email })
})

app.post('/api/manufacturers/apply', async (c) => {
  if (!isStoreConfigured()) return c.json({ success: false, message: 'Applications are not available right now' }, 503)
  let form: FormData
  try {
    form = await c.req.formData()
  } catch {
    return c.json({ success: false, message: 'Could not read the application form. If you attached a large brochure, try a smaller PDF or submit without the file.' }, 413)
  }
  const companyName = formText(form, 'companyName')
  const email = formText(form, 'email')
  const contactName = formText(form, 'contactName')
  if (!companyName || !email || !contactName) return c.json({ success: false, message: 'Company name, contact name, and email are required' }, 400)
  try {
    const brochureFile = form.get('brochure')
    const brochureBuffer = brochureFile instanceof File && brochureFile.size > 0
      ? Buffer.from(await brochureFile.arrayBuffer())
      : null
    const brochure = await uploadFormDocument(brochureFile, 'accord/manufacturers', slugifyName(companyName) || 'maker')
    const item = await createManufacturer({
      companyName,
      contactName,
      email,
      phone: formText(form, 'phone'),
      website: formText(form, 'website'),
      productsOfInterest: formText(form, 'productsOfInterest'),
      notes: formText(form, 'notes'),
      brochure,
    })
    try {
      const { notifyManufacturerInterest } = await import('../../lib/mail')
      const attachment = brochureBuffer && brochureFile instanceof File
        ? {
            filename: (brochureFile.name || 'brochure.pdf').replace(/[/\\]/g, '').slice(0, 180),
            content: brochureBuffer,
            contentType: brochureFile.type || 'application/pdf',
          }
        : null
      await notifyManufacturerInterest({
        companyName,
        contactName,
        email,
        phone: formText(form, 'phone'),
        website: formText(form, 'website'),
        productsOfInterest: formText(form, 'productsOfInterest'),
        notes: formText(form, 'notes'),
        brochure: attachment,
      })
    } catch (error) {
      console.error('[mail] manufacturer email failed', error instanceof Error ? error.message : error)
    }
    return c.json({ success: true, data: { token: item.token, status: item.status } })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not submit application' }, 500)
  }
})

app.get('/api/manufacturers/status', async (c) => {
  const item = await getManufacturerByToken(c.req.query('token') || '')
  if (!item) return c.json({ success: false, message: 'Application not found' }, 404)
  return c.json({
    success: true,
    data: {
      companyName: item.companyName,
      status: item.status,
      adminNote: item.adminNote,
      createdAt: item.createdAt,
    },
  })
})

async function authorizeImport(c: { req: { header: (name: string) => string | undefined } } & Parameters<typeof sessionFrom>[0]) {
  if (sessionFrom(c)) return true
  const key = c.req.header('x-import-key') || ''
  const expected = process.env.CATALOG_IMPORT_KEY || process.env.ADMIN_SESSION_SECRET || ''
  return Boolean(expected) && key === expected
}

app.get('/api/admin/catalog-import', async (c) => {
  if (!(await authorizeImport(c))) return c.json({ success: false, message: 'Sign in required' }, 401)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  try {
    return c.json({ success: true, data: await catalogImportStatus() })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 503)
  }
})

app.post('/api/admin/catalog-import', async (c) => {
  if (!(await authorizeImport(c))) return c.json({ success: false, message: 'Sign in required' }, 401)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  const body = await c.req.json().catch(() => ({})) as { limit?: number }
  const limit = Math.max(1, Math.min(20, Number(body.limit) || 6))
  try {
    return c.json({ success: true, data: await importCatalogBatch(limit) })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 503)
  }
})

app.post('/api/admin/categories', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  const form = await c.req.formData()
  const name = formText(form, 'name')
  if (!name) return c.json({ success: false, message: 'Category name is required' }, 400)
  try {
    const data = await createCatalogCategory({ name, description: formText(form, 'description') })
    invalidatePublicCatalog()
    return c.json({ success: true, data })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.get('/api/admin/catalog', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const catalog = await getCatalog(undefined, { includeHidden: true })
  return c.json({ success: true, catalog })
})

app.post('/api/admin/products', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  const form = await c.req.formData()
  const name = formText(form, 'name')
  if (!name) return c.json({ success: false, message: 'Product name is required' }, 400)
  try {
    const product = await createCatalogProduct({
      name,
      description: formText(form, 'description'),
      details: formText(form, 'details'),
      categoryId: formText(form, 'categoryId'),
      categoryName: formText(form, 'categoryName'),
      manufacturer: formText(form, 'manufacturer'),
      price: Number(formText(form, 'price')) || 0,
      inStock: form.get('inStock') === 'true',
      featured: form.get('featured') === 'true',
      seo: parseSeo({
        focusKeyword: formText(form, 'focusKeyword'),
        seoTitle: formText(form, 'seoTitle'),
        seoDescription: formText(form, 'seoDescription'),
        seoSlug: formText(form, 'seoSlug'),
        seoKeywords: formText(form, 'seoKeywords'),
        imageAlt: formText(form, 'imageAlt'),
      }),
      slug: formText(form, 'seoSlug'),
    })
    const files = form.getAll('file').filter((item): item is File => item instanceof File)
    for (const file of files) {
      if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) continue
      const buffer = Buffer.from(await file.arrayBuffer())
      const prepared = await prepareStoredImage(buffer, file.name || 'product.jpg', file.type)
      await mysqlAddProductImage(product.id, prepared.buffer, prepared.filename, prepared.mime)
    }
    invalidatePublicCatalog()
    return c.json({ success: true, data: product })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.get('/api/admin/products/csv-template', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.body(PRODUCT_CSV_TEMPLATE, 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="accord-products-template.csv"',
    'Cache-Control': 'private, no-store',
  })
})

app.post('/api/admin/products/csv', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  const form = await c.req.formData()
  const file = form.get('file')
  if (!(file instanceof File) || !file.size) return c.json({ success: false, message: 'Upload a CSV file' }, 400)
  const name = file.name.toLowerCase()
  if (!name.endsWith('.csv') && file.type && !file.type.includes('csv') && !file.type.includes('excel')) {
    return c.json({ success: false, message: 'Use a .csv file' }, 400)
  }
  try {
    const text = await file.text()
    const data = await importProductsFromCsv(text)
    invalidatePublicCatalog()
    return c.json({ success: true, data })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.get('/api/admin/products/export', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  try {
    const catalog = await getCatalog(undefined, { includeHidden: true })
    const xml = productsToExcelXml(catalog.products)
    const stamp = new Date().toISOString().slice(0, 10)
    return c.body(xml, 200, {
      'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
      'Content-Disposition': `attachment; filename="accord-products-${stamp}.xls"`,
      'Cache-Control': 'private, no-store',
    })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.patch('/api/admin/products/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  const id = c.req.param('id')
  const body = await c.req.json().catch(() => ({})) as { name?: string; description?: string; details?: string; distributedFor?: string; hidden?: boolean; checkout?: boolean }
  if (!String(body.name || '').trim() && body.description === undefined && body.details === undefined && body.distributedFor === undefined && typeof body.hidden !== 'boolean' && typeof body.checkout !== 'boolean') {
    return c.json({ success: false, message: 'Nothing to update' }, 400)
  }
  try {
    const data = await updateCatalogProduct(id, {
      name: String(body.name || '').trim() || undefined,
      description: body.description,
      details: body.details,
      distributedFor: body.distributedFor,
      hidden: typeof body.hidden === 'boolean' ? body.hidden : undefined,
      checkout: typeof body.checkout === 'boolean' ? body.checkout : undefined,
    })
    invalidatePublicCatalog()
    return c.json({ success: true, data })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.delete('/api/admin/products/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  try {
    await deleteCatalogProduct(c.req.param('id'))
    invalidatePublicCatalog()
    return c.json({ success: true })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.get('/api/admin/jobs', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listJobs(false) })
})

app.post('/api/admin/jobs', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const title = formText(form, 'title')
  const description = formText(form, 'description')
  if (!title || !description) return c.json({ success: false, message: 'Title and details are required' }, 400)
  let image: { publicId: string; secureUrl: string } | null = null
  const file = form.get('image')
  if (file instanceof File && file.size > 0) {
    image = await uploadFormImage(file, 'tarumed/jobs', slugifyName(title) || 'job')
  }
  const job = await createJob({
    title,
    slug: slugifyName(title) || 'role',
    location: formText(form, 'location') || 'Nairobi',
    employmentType: formText(form, 'employmentType') || 'Full time',
    department: formText(form, 'department'),
    summary: formText(form, 'summary') || description.slice(0, 160),
    description,
    requirements: formText(form, 'requirements'),
    applyEmail: formText(form, 'applyEmail') || COMPANY.careersEmail,
    image,
    published: formText(form, 'published') !== 'false',
  })
  return c.json({ success: true, data: job })
})

app.patch('/api/admin/jobs/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const id = c.req.param('id')
  const existing = await getJobById(id)
  if (!existing) return c.json({ success: false, message: 'Job not found' }, 404)
  const form = await c.req.formData()
  const title = formText(form, 'title') || existing.title
  let image = existing.image
  const file = form.get('image')
  if (file instanceof File && file.size > 0) {
    image = await uploadFormImage(file, 'tarumed/jobs', slugifyName(title) || 'job')
    if (existing.image?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(existing.image.publicId).catch(() => undefined)
  }
  if (formText(form, 'removeImage') === 'true') {
    if (existing.image?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(existing.image.publicId).catch(() => undefined)
    image = null
  }
  const job = await updateJob(id, {
    title,
    slug: slugifyName(title) || existing.slug,
    location: formText(form, 'location') || existing.location,
    employmentType: formText(form, 'employmentType') || existing.employmentType,
    department: formText(form, 'department'),
    summary: formText(form, 'summary') || existing.summary,
    description: formText(form, 'description') || existing.description,
    requirements: formText(form, 'requirements'),
    applyEmail: formText(form, 'applyEmail') || COMPANY.careersEmail,
    image,
    published: formText(form, 'published') !== 'false',
  })
  return c.json({ success: true, data: job })
})

app.delete('/api/admin/jobs/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteJob(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Job not found' }, 404)
  if (removed.image?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(removed.image.publicId).catch(() => undefined)
  return c.json({ success: true })
})

app.get('/api/admin/job-applications', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    return c.json({ success: true, data: await listJobApplications() })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true, data: [] })
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load applications' }, 500)
  }
})

app.get('/api/admin/job-applications/:id/cv', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const file = await getJobApplicationCv(c.req.param('id'))
  if (!file) return c.json({ success: false, message: 'CV not found' }, 404)
  const name = (file.downloadName || 'cv.pdf').replace(/"/g, '')
  return new Response(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.mime || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'private, no-store',
    },
  })
})

app.patch('/api/admin/job-applications/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const body = await c.req.json().catch(() => ({})) as { status?: string }
  const status = body.status === 'reviewed' ? 'reviewed' : body.status === 'new' ? 'new' : null
  if (!status) return c.json({ success: false, message: 'status must be new or reviewed' }, 400)
  try {
    const data = await updateJobApplicationStatus(c.req.param('id'), status)
    return c.json({ success: true, data })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not update application' }, 400)
  }
})

app.delete('/api/admin/job-applications/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    await deleteJobApplication(c.req.param('id'))
    return c.json({ success: true })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not delete application' }, 400)
  }
})

app.get('/api/admin/settings', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const settings = await getSiteSettings()
  return c.json({ success: true, showPrices: settings.showPrices })
})

app.post('/api/admin/settings', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const body = z.object({ showPrices: z.boolean() }).parse(await c.req.json())
  const settings = await updateSiteSettings({ showPrices: body.showPrices })
  return c.json({ success: true, showPrices: settings.showPrices })
})

app.post('/api/admin/password', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error || !auth.session) return c.json(auth.error || { success: false, message: 'Sign in required' }, auth.status || 401)
  try {
    const body = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
      confirmPassword: z.string().min(8).max(128),
    }).parse(await c.req.json())
    if (body.newPassword !== body.confirmPassword) {
      return c.json({ success: false, message: 'New password and confirmation do not match' }, 400)
    }
    const result = await setAdminPanelPassword(auth.session.email, body.currentPassword, body.newPassword)
    if (!result.ok) return c.json({ success: false, message: result.message }, 400)
    return c.json({ success: true, message: result.message })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not update password' }, 400)
  }
})

app.post('/api/admin/product-details', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const body = z.object({
    erpProductId: z.string().min(1),
    details: z.string().max(8000),
    distributedFor: z.string().max(200).optional(),
  }).parse(await c.req.json())
  const data = await updateProductDetails(body.erpProductId, body.details.trim(), { distributedFor: body.distributedFor?.trim() || '' })
  return c.json({ success: true, data })
})

app.post('/api/admin/product-image', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const erpProductId = String(form.get('erpProductId') || '').trim()
  const installation = String(form.get('installation') || '') === 'true'
  const files = form.getAll('file').filter((item): item is File => item instanceof File)
  if (!erpProductId || !files.length) return c.json({ success: false, message: 'erpProductId and image files are required' }, 400)
  const uploaded = []
  for (const file of files) {
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) continue
    const buffer = Buffer.from(await file.arrayBuffer())
    const prepared = await prepareStoredImage(buffer, file.name || 'product.jpg', file.type)
    if (isMysqlConfigured()) {
      uploaded.push(await mysqlAddProductImage(erpProductId, prepared.buffer, prepared.filename, prepared.mime, installation))
      continue
    }
    const result = await uploadProductImage(prepared.buffer, erpProductId)
    uploaded.push(await addProductImage(erpProductId, { publicId: result.public_id, secureUrl: result.secure_url, installation }))
  }
  if (!uploaded.length) return c.json({ success: false, message: 'No valid images uploaded' }, 400)
  return c.json({ success: true, data: uploaded.at(-1) })
})

app.patch('/api/admin/product-image', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const body = z.object({ erpProductId: z.string().min(1), publicId: z.string().min(1), installation: z.boolean() }).parse(await c.req.json())
  await setProductImageInstallation(body.erpProductId, body.publicId, body.installation)
  return c.json({ success: true })
})

app.delete('/api/admin/product-image', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const body = z.object({ erpProductId: z.string().min(1), publicId: z.string().min(1) }).parse(await c.req.json())
  const existing = await removeProductImage(body.erpProductId, body.publicId)
  if (existing?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(existing.publicId).catch(() => undefined)
  else if (existing?.publicId && isCloudinaryConfigured()) await deleteCloudinaryImage(existing.publicId).catch(() => undefined)
  return c.json({ success: true })
})

app.get('/api/admin/redirects', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listRedirects() })
})

app.post('/api/admin/redirects', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const from = formText(form, 'from')
  const to = formText(form, 'to')
  if (!from || !to) return c.json({ success: false, message: 'From and to paths are required' }, 400)
  const item = await createRedirect({ from, to, status: Number(formText(form, 'status') || 301) })
  return c.json({ success: true, data: item })
})

app.patch('/api/admin/redirects/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const existing = await getRedirectById(c.req.param('id'))
  if (!existing) return c.json({ success: false, message: 'Redirect not found' }, 404)
  const form = await c.req.formData()
  const item = await updateRedirect(c.req.param('id'), {
    from: formText(form, 'from') || existing.from,
    to: formText(form, 'to') || existing.to,
    status: Number(formText(form, 'status') || existing.status),
  })
  return c.json({ success: true, data: item })
})

app.delete('/api/admin/redirects/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteRedirect(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Redirect not found' }, 404)
  return c.json({ success: true })
})

app.get('/api/admin/catalogues', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await catalogueAnalytics() })
})

app.post('/api/admin/catalogues', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const title = formText(form, 'title')
  const erpProductId = formText(form, 'erpProductId')
  if (!title || !erpProductId) return c.json({ success: false, message: 'Title and product ID are required' }, 400)
  const catalog = await getCatalog()
  const product = catalog.products.find((item) => item.id === erpProductId)
  const upload = form.get('file')
  if (!(upload instanceof File) || upload.size <= 0) return c.json({ success: false, message: 'Upload a PDF catalogue' }, 400)
  const isPdf = upload.type === 'application/pdf' || upload.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) return c.json({ success: false, message: 'Upload a PDF catalogue' }, 400)
  if (upload.size > 20 * 1024 * 1024) return c.json({ success: false, message: 'Upload a PDF under 20MB' }, 400)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'Document storage is not configured' }, 503)
  try {
    const item = await createCatalogue({
      title,
      erpProductId,
      categoryId: product?.categoryId || '',
      productName: product?.name || '',
      file: { publicId: '', secureUrl: '' },
      fileBytes: Buffer.from(await upload.arrayBuffer()),
      filename: upload.name || 'catalogue.pdf',
      mime: upload.type || 'application/pdf',
    })
    return c.json({ success: true, data: item, catalogues: await listCatalogues() })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Could not save the catalogue right now. Please try again shortly.' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not upload catalogue' }, 500)
  }
})

app.delete('/api/admin/catalogues/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteCatalogue(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Catalogue not found' }, 404)
  if (removed.file?.publicId && !removed.file.publicId.startsWith('mysql:')) {
    await deleteCloudinaryImage(removed.file.publicId, 'raw').catch(() => undefined)
  }
  return c.json({ success: true })
})

app.get('/api/admin/manufacturers', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listManufacturers() })
})

app.patch('/api/admin/manufacturers', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const id = formText(form, 'id')
  const status = formText(form, 'status')
  if (!id || !['approved', 'rejected', 'pending'].includes(status)) return c.json({ success: false, message: 'Valid id and status are required' }, 400)
  const item = await updateManufacturer(id, { status: status as 'approved' | 'rejected' | 'pending', adminNote: formText(form, 'adminNote') })
  if (!item) return c.json({ success: false, message: 'Submission not found' }, 404)
  return c.json({ success: true, data: item })
})

app.get('/api/admin/performance', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    return c.json({ success: true, data: await getCategoryPerformance() })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true, data: [] })
    throw error
  }
})

function analyticsQueryRange(c: { req: { query: (name: string) => string | undefined } }) {
  return parseAnalyticsRange({
    range: c.req.query('range') || c.req.query('period') || '',
    start: c.req.query('start_date') || c.req.query('from') || '',
    end: c.req.query('end_date') || c.req.query('to') || '',
  })
}

app.get('/api/admin/analytics/overview', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const data = await kenyaAnalyticsOverview(analyticsQueryRange(c), { device: c.req.query('device_type') || '', visitorType: c.req.query('visitor_type') || '' })
    return c.json({ success: true, data })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load analytics' }, 500)
  }
})

app.get('/api/admin/analytics/kenya-map', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const data = await kenyaAnalyticsOverview(analyticsQueryRange(c))
    return c.json({ success: true, data: { range: data.range, counties: data.counties, updatedAt: data.updatedAt } })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load map' }, 500)
  }
})

app.get('/api/admin/analytics/counties/compare', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const codes = String(c.req.query('codes') || c.req.query('county_code') || '').split(',').map((item) => item.trim()).filter(Boolean)
  try {
    const data = await kenyaCountyCompare(codes, analyticsQueryRange(c))
    return c.json({ success: true, data })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not compare counties' }, 500)
  }
})

app.get('/api/admin/analytics/counties/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const data = await kenyaCountyDetail(c.req.param('id'), analyticsQueryRange(c))
    if (!data) return c.json({ success: false, message: 'County not found' }, 404)
    return c.json({ success: true, data })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load county' }, 500)
  }
})

app.get('/api/admin/analytics/counties', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const data = await kenyaAnalyticsOverview(analyticsQueryRange(c))
    return c.json({ success: true, data: data.counties })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load counties' }, 500)
  }
})

app.get('/api/admin/analytics/products', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const data = await kenyaAnalyticsOverview(analyticsQueryRange(c))
    return c.json({ success: true, data: data.topProducts })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load products' }, 500)
  }
})

app.get('/api/admin/analytics/traffic-sources', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const data = await kenyaAnalyticsOverview(analyticsQueryRange(c))
    return c.json({ success: true, data: data.trafficSources })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not load traffic sources' }, 500)
  }
})

app.get('/api/admin/analytics/export', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const range = analyticsQueryRange(c)
    const data = await kenyaAnalyticsOverview(range)
    const csv = kenyaOverviewCsv(data)
    return c.body(csv, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="kenya-analytics-${range.start}-to-${range.end}.csv"`,
      'Cache-Control': 'private, no-store',
    })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: false, message: 'Analytics are unavailable right now' }, 503)
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not export analytics' }, 500)
  }
})

app.get('/api/admin/visitors', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const period = c.req.query('period')
  const from = c.req.query('from')
  const to = c.req.query('to')
  try {
    if (period || from || to) {
      return c.json({ success: true, data: await getVisitorReport({ period, from, to }) })
    }
    return c.json({ success: true, data: await getVisitorStats(90) })
  } catch (error) {
    if (isMysqlConnectError(error)) {
      if (period || from || to) {
        return c.json({ success: true, data: emptyVisitorReport(parsePeriod(period)) })
      }
        return c.json({ success: true, data: { today: { date: '', visitors: 0, pageviews: 0, newVisitors: 0 }, days: [] } })
    }
    throw error
  }
})

app.get('/api/admin/search', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const period = c.req.query('period')
  const from = c.req.query('from')
  const to = c.req.query('to')
  const q = c.req.query('q')
  const kind = c.req.query('kind')
  try {
    return c.json({ success: true, data: await getSearchReport({ period, from, to, q, kind }) })
  } catch (error) {
    if (isMysqlConnectError(error)) {
      return c.json({ success: true, data: emptySearchReport(parseSearchPeriod(period)) })
    }
    throw error
  }
})

app.get('/api/admin/search/export', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const period = c.req.query('period')
  const from = c.req.query('from')
  const to = c.req.query('to')
  const q = c.req.query('q')
  const kind = c.req.query('kind')
  try {
    const [report, history] = await Promise.all([
      getSearchReport({ period, from, to, q, kind }),
      listSearchExport({ period, from, to, q, kind }),
    ])
    const xml = searchReportToExcelXml({ ...report, history })
    const stamp = new Date().toISOString().slice(0, 10)
    return c.body(xml, 200, {
      'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
      'Content-Disposition': `attachment; filename="accord-search-intent-${stamp}.xls"`,
      'Cache-Control': 'private, no-store',
    })
  } catch (error) {
    if (isMysqlConnectError(error)) {
      const xml = searchReportToExcelXml(emptySearchReport(parseSearchPeriod(period)))
      const stamp = new Date().toISOString().slice(0, 10)
      return c.body(xml, 200, {
        'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
        'Content-Disposition': `attachment; filename="accord-search-intent-${stamp}.xls"`,
        'Cache-Control': 'private, no-store',
      })
    }
    throw error
  }
})

app.get('/api/admin/orders', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    return c.json({ success: true, data: await listCheckoutOrders() })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true, data: [] })
    throw error
  }
})

app.get('/api/admin/interest', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    return c.json({ success: true, data: await listClientInterestBoard() })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true, data: [] })
    throw error
  }
})

app.put('/api/admin/checkout/products', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  if (!isMysqlConfigured()) return c.json({ success: false, message: 'MySQL is not configured' }, 503)
  const body = await c.req.json().catch(() => ({})) as { productIds?: unknown }
  const productIds = Array.isArray(body.productIds) ? body.productIds.map((id) => String(id || '')) : []
  try {
    await replaceProductCheckout(productIds)
    invalidatePublicCatalog()
    return c.json({ success: true })
  } catch (error) {
    return c.json({ success: false, message: databaseErrorMessage(error) }, 400)
  }
})

app.get('/api/admin/offers', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listOffers(false) })
})

app.post('/api/admin/offers', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const title = formText(form, 'title')
  if (!title) return c.json({ success: false, message: 'Title is required' }, 400)
  const banner = await uploadFormImage(form.get('banner'), 'tarumed/offers', slugifyName(title) || 'offer')
  const item = await createOffer({
    title,
    description: formText(form, 'description'),
    discountText: formText(form, 'discountText'),
    kind: formText(form, 'kind') === 'custom' ? 'custom' : 'products',
    productIds: csvIds(formText(form, 'productIds')),
    productPrices: parseOfferProductPrices(formText(form, 'productPrices')),
    price: Number(formText(form, 'price')) || 0,
    compareAt: Number(formText(form, 'compareAt')) || 0,
    showPrice: formChecked(form, 'showPrice'),
    customProductId: '',
    startDate: formText(form, 'startDate') || new Date().toISOString(),
    endDate: formText(form, 'endDate') || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    banner,
    showHeader: formChecked(form, 'showHeader'),
    headerTagline: formText(form, 'headerTagline'),
    headerCta: formText(form, 'headerCta'),
    slug: formText(form, 'seoSlug'),
    seo: parseSeo({
      focusKeyword: formText(form, 'focusKeyword'),
      seoTitle: formText(form, 'seoTitle'),
      seoDescription: formText(form, 'seoDescription'),
      seoSlug: formText(form, 'seoSlug'),
      seoKeywords: formText(form, 'seoKeywords'),
      imageAlt: formText(form, 'imageAlt'),
    }),
    published: formChecked(form, 'published'),
  })
  invalidatePublicCatalog()
  return c.json({ success: true, data: item })
})

app.patch('/api/admin/offers/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const existing = await getOfferById(c.req.param('id'))
  if (!existing) return c.json({ success: false, message: 'Offer not found' }, 404)
  const form = await c.req.formData()
  const title = formText(form, 'title') || existing.title
  let banner = existing.banner
  const uploaded = await uploadFormImage(form.get('banner'), 'tarumed/offers', slugifyName(title) || 'offer')
  if (uploaded) banner = uploaded
  if (formText(form, 'removeImage') === 'true') banner = null
  const item = await updateOffer(c.req.param('id'), {
    title,
    description: formText(form, 'description'),
    discountText: formText(form, 'discountText'),
    kind: formText(form, 'kind') === 'custom' ? 'custom' : existing.kind || 'products',
    productIds: csvIds(formText(form, 'productIds')),
    productPrices: parseOfferProductPrices(formText(form, 'productPrices')),
    price: Number(formText(form, 'price') || existing.price) || 0,
    compareAt: Number(formText(form, 'compareAt') || existing.compareAt) || 0,
    showPrice: form.has('showPrice') ? formChecked(form, 'showPrice') : existing.showPrice,
    startDate: formText(form, 'startDate') || existing.startDate,
    endDate: formText(form, 'endDate') || existing.endDate,
    banner,
    showHeader: form.has('showHeader') ? formChecked(form, 'showHeader') : existing.showHeader,
    headerTagline: form.has('headerTagline') ? formText(form, 'headerTagline') : existing.headerTagline,
    headerCta: form.has('headerCta') ? formText(form, 'headerCta') : existing.headerCta,
    seo: parseSeo({
      focusKeyword: formText(form, 'focusKeyword'),
      seoTitle: formText(form, 'seoTitle'),
      seoDescription: formText(form, 'seoDescription'),
      seoSlug: formText(form, 'seoSlug'),
      seoKeywords: formText(form, 'seoKeywords'),
      imageAlt: formText(form, 'imageAlt'),
    }),
    published: formChecked(form, 'published'),
  })
  invalidatePublicCatalog()
  return c.json({ success: true, data: item })
})

app.delete('/api/admin/offers/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteOffer(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Offer not found' }, 404)
  invalidatePublicCatalog()
  return c.json({ success: true })
})

app.get('/api/admin/offers/stats', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const [stats, events] = await Promise.all([getOfferEventStats(), listOfferEvents(80)])
    return c.json({ success: true, data: { ...stats, events } })
  } catch (error) {
    if (isMysqlConnectError(error)) return c.json({ success: true, data: { clicks: 0, whatsapp: 0, products: [], events: [] } })
    return c.json({ success: false, message: databaseErrorMessage(error) }, 503)
  }
})

app.post('/api/admin/media', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  try {
    const form = await c.req.formData()
    const uploaded = await uploadFormImage(form.get('file'), formText(form, 'folder') || 'tarumed/events', slugifyName(formText(form, 'name')) || 'image')
    if (!uploaded) return c.json({ success: false, message: 'Upload a valid image under 8MB' }, 400)
    return c.json({ success: true, data: uploaded })
  } catch (error) {
    return c.json({ success: false, message: error instanceof Error ? error.message : 'Could not upload image' }, 400)
  }
})

app.get('/api/admin/events', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listEvents(false) })
})

app.post('/api/admin/events', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const title = formText(form, 'title')
  if (!title) return c.json({ success: false, message: 'Title is required' }, 400)
  const cover = await uploadFormImage(form.get('cover'), 'tarumed/events', slugifyName(title) || 'event')
  const body = parseEventBody(formText(form, 'body'), formText(form, 'description'))
  const item = await createEvent({
    title,
    slug: formText(form, 'slug'),
    description: formText(form, 'description') || excerptFromBody(body),
    startAt: formText(form, 'startAt') || new Date().toISOString(),
    location: formText(form, 'location'),
    cover,
    registrationUrl: formText(form, 'registrationUrl'),
    body,
    published: formChecked(form, 'published'),
  })
  return c.json({ success: true, data: item })
})

app.patch('/api/admin/events/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const existing = await getEventById(c.req.param('id'))
  if (!existing) return c.json({ success: false, message: 'Event not found' }, 404)
  const form = await c.req.formData()
  const title = form.has('title') ? formText(form, 'title') || existing.title : existing.title
  let cover = existing.cover
  const uploaded = await uploadFormImage(form.get('cover'), 'tarumed/events', slugifyName(title) || 'event')
  if (uploaded) cover = uploaded
  if (formText(form, 'removeImage') === 'true') cover = null
  const body = form.has('body')
    ? parseEventBody(form.get('body'), formText(form, 'description') || existing.description)
    : existing.body
  const item = await updateEvent(c.req.param('id'), {
    title,
    slug: form.has('slug') ? formText(form, 'slug') || existing.slug : existing.slug,
    description: form.has('description') ? formText(form, 'description') || excerptFromBody(body) : existing.description,
    startAt: form.has('startAt') ? formText(form, 'startAt') || existing.startAt : existing.startAt,
    location: form.has('location') ? formText(form, 'location') : existing.location,
    cover,
    registrationUrl: form.has('registrationUrl') ? formText(form, 'registrationUrl') : existing.registrationUrl,
    body,
    published: form.has('published') ? formChecked(form, 'published') : existing.published,
  })
  return c.json({ success: true, data: item })
})

app.post('/api/admin/events/:id/duplicate', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const existing = await getEventById(c.req.param('id'))
  if (!existing) return c.json({ success: false, message: 'Event not found' }, 404)
  const item = await createEvent({
    title: `${existing.title.replace(/\s+\(copy\)\s*$/i, '')} (copy)`,
    slug: '',
    description: existing.description,
    startAt: existing.startAt,
    location: existing.location,
    cover: existing.cover,
    registrationUrl: existing.registrationUrl,
    body: existing.body,
    published: false,
  })
  return c.json({ success: true, data: item })
})

app.delete('/api/admin/events/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteEvent(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Event not found' }, 404)
  return c.json({ success: true })
})

app.get('/api/admin/installations', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listInstallations(false) })
})

app.post('/api/admin/installations', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const title = formText(form, 'title')
  const body = formText(form, 'body')
  if (!title || !body) return c.json({ success: false, message: 'Title and details are required' }, 400)
  const cover = await uploadFormImage(form.get('cover'), 'tarumed/installations', slugifyName(title) || 'install')
  const item = await createInstallation({
    title,
    facility: formText(form, 'facility'),
    location: formText(form, 'location'),
    body,
    productIds: csvIds(formText(form, 'productIds')),
    categoryIds: csvIds(formText(form, 'categoryIds')),
    cover,
    published: formChecked(form, 'published'),
  })
  return c.json({ success: true, data: item })
})

app.patch('/api/admin/installations/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const existing = await getInstallationById(c.req.param('id'))
  if (!existing) return c.json({ success: false, message: 'Installation not found' }, 404)
  const form = await c.req.formData()
  const title = formText(form, 'title') || existing.title
  let cover = existing.cover
  const uploaded = await uploadFormImage(form.get('cover'), 'tarumed/installations', slugifyName(title) || 'install')
  if (uploaded) cover = uploaded
  if (formText(form, 'removeImage') === 'true') cover = null
  const item = await updateInstallation(c.req.param('id'), {
    title,
    slug: slugifyName(title) || existing.slug,
    facility: formText(form, 'facility'),
    location: formText(form, 'location'),
    body: formText(form, 'body') || existing.body,
    productIds: csvIds(formText(form, 'productIds')),
    categoryIds: csvIds(formText(form, 'categoryIds')),
    cover,
    published: formChecked(form, 'published'),
  })
  return c.json({ success: true, data: item })
})

app.delete('/api/admin/installations/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteInstallation(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Installation not found' }, 404)
  return c.json({ success: true })
})

app.get('/api/admin/company-profile', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  return c.json({ success: true, data: await listCompanyProfilePages(false) })
})

app.post('/api/admin/company-profile', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const title = formText(form, 'title')
  if (!title) return c.json({ success: false, message: 'Title is required' }, 400)
  const image = await uploadFormImage(form.get('image'), 'tarumed/profile', slugifyName(title) || 'profile')
  const item = await createCompanyProfilePage({
    title,
    body: formText(form, 'body'),
    image,
    order: Number(formText(form, 'order') || '0') || 0,
    published: formChecked(form, 'published'),
  })
  return c.json({ success: true, data: item })
})

app.patch('/api/admin/company-profile/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const existing = await getCompanyProfilePageById(c.req.param('id'))
  if (!existing) return c.json({ success: false, message: 'Profile page not found' }, 404)
  const form = await c.req.formData()
  const title = formText(form, 'title') || existing.title
  let image = existing.image
  const uploaded = await uploadFormImage(form.get('image'), 'tarumed/profile', slugifyName(title) || 'profile')
  if (uploaded) {
    if (existing.image?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(existing.image.publicId).catch(() => undefined)
    image = uploaded
  }
  if (formText(form, 'removeImage') === 'true') {
    if (image?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(image.publicId).catch(() => undefined)
    image = null
  }
  const item = await updateCompanyProfilePage(c.req.param('id'), {
    title,
    body: formText(form, 'body'),
    image,
    order: Number(formText(form, 'order') || String(existing.order)) || existing.order,
    published: formChecked(form, 'published'),
  })
  return c.json({ success: true, data: item })
})

app.delete('/api/admin/company-profile/:id', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const removed = await deleteCompanyProfilePage(c.req.param('id'))
  if (!removed) return c.json({ success: false, message: 'Profile page not found' }, 404)
  if (removed.image?.publicId?.startsWith('mysql:')) await mysqlDeleteFile(removed.image.publicId).catch(() => undefined)
  return c.json({ success: true })
})

app.post('/api/admin/company-profile/pdf', async (c) => {
  const auth = requireAdmin(c)
  if (auth.error) return c.json(auth.error, auth.status)
  const form = await c.req.formData()
  const file = form.get('file')
  if (!(file instanceof File) || file.size <= 0) return c.json({ success: false, message: 'Upload a PDF company profile' }, 400)
  const pages = await replaceCompanyProfileFromPdf(Buffer.from(await file.arrayBuffer()), file.name || 'profile.pdf')
  return c.json({ success: true, count: pages.length, data: pages })
})

export default app
