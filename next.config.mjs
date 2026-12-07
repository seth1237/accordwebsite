import os from 'node:os'

const isProdBuild = process.env.NODE_ENV === 'production' && !process.env.VERCEL

function localDevOrigins() {
  const origins = new Set(['127.0.0.1', 'localhost'])
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs || []) {
      if (addr.family === 'IPv4' && !addr.internal) origins.add(addr.address)
    }
  }
  return [...origins]
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: localDevOrigins(),
  // Standalone is for Docker/VPS production builds only. Skip it in `next dev`
  // and on Vercel (Vercel needs NFT traces such as next-server.js.nft.json).
  ...(isProdBuild ? { output: 'standalone' } : {}),
  poweredByHeader: false,
  compress: true,
  serverExternalPackages: ['mongodb', 'mysql2', 'sharp'],
  experimental: {
    proxyClientMaxBodySize: '50mb',
    serverActions: { bodySizeLimit: '50mb' },
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'backend.codewithseth.co.ke' },
      { protocol: 'https', hostname: 'accordmedical.co.ke' },
      { protocol: 'https', hostname: 'accord.codewithseth.co.ke' },
    ],
  },
  async redirects() {
    return [
      { source: '/shop', destination: '/products', permanent: true },
      { source: '/shop/:path*', destination: '/products', permanent: true },
      { source: '/contact', destination: '/get-in-touch/contact', permanent: true },
      { source: '/contact-us', destination: '/get-in-touch/contact', permanent: true },
      { source: '/about', destination: '/about.html', permanent: true },
      { source: '/about-us', destination: '/about.html', permanent: true },
      { source: '/about-us/', destination: '/about.html', permanent: true },
      { source: '/news', destination: '/blog', permanent: true, statusCode: 301 },
      { source: '/post/:slug', destination: '/blog/:slug', permanent: true, statusCode: 301 },
      { source: '/products/:path+', destination: '/product/:path+', permanent: true },
      { source: '/categories/:id', destination: '/category/:id', permanent: true },
      { source: '/product-category/:path*', destination: '/category/:path*', permanent: true },
      { source: '/category/all', destination: '/products', permanent: true },
      { source: '/category/hospital-furniture', destination: '/category/furniture', permanent: true },
      { source: '/category/homecare-equipment', destination: '/category/homecare', permanent: true },
      { source: '/category/laboratory-equipment', destination: '/category/laboratory', permanent: true },
      { source: '/category/maternity-equipment', destination: '/category/maternity', permanent: true },
      { source: '/category/theatre-and-intensive-care-unit-icu-equipment', destination: '/category/theatre-intensive-care-unit', permanent: true },
      { source: '/category/operating-theatre-equipment', destination: '/category/theatre-intensive-care-unit', permanent: true },
      { source: '/category/imaging-equipment', destination: '/category/imaging', permanent: true },
      { source: '/category/renal-equipment', destination: '/category/renal', permanent: true },
      { source: '/category/dental-equipment', destination: '/category/dental', permanent: true },
      { source: '/category/hosptital-furniture', destination: '/category/furniture', permanent: true },
      { source: '/brand/:slug', destination: '/manufacturers', permanent: true },
      { source: '/product-tag/:slug', destination: '/products', permanent: true },
      { source: '/data-policy.html', destination: '/privacy-policy.html', permanent: true },
      { source: '/return-policy.html', destination: '/privacy-policy.html', permanent: true },
      { source: '/shipping-policy.html', destination: '/privacy-policy.html', permanent: true },
      { source: '/vacancy/sample', destination: '/jobs', permanent: true },
      { source: '/feed', destination: '/', permanent: true },
      { source: '/feed/:path*', destination: '/', permanent: true },
      { source: '/jobs/:slug((?!apply$)[^/]+)', destination: '/vacancy/:slug', permanent: true },
      { source: '/quote', destination: '/customer-request/get-quote', permanent: true },
      { source: '/cart/view', destination: '/customer-request/get-quote', permanent: true },
      { source: '/privacy.html', destination: '/privacy-policy.html', permanent: true },
      { source: '/product/5-part-hematology-analyser', destination: '/product/5-part-hematology-analyser-z50', permanent: true },
      { source: '/product/coagulation-analyzer-sk5002', destination: '/product/coagulation-analyzer', permanent: true },
      { source: '/product/patient-stretcher', destination: '/product/patient-stretcher-ordinary', permanent: true },
      { source: '/product/baby-incubator-bb-100standard', destination: '/product/baby-incubator-bb-100-top-grade', permanent: true },
      { source: '/product/klite-c-electrolyte-analyzer', destination: '/product/electrolyte-analyzer-aft-800', permanent: true },
      { source: '/product/icu-ventilator', destination: '/product/ventilator-machine', permanent: true },
      { source: '/product/color-doppler-ultrasound-machine-renal-carotid-arterial', destination: '/product/ultrasound-machine-qbit-7', permanent: true },
      { source: '/product/operating-theatre-setup-installation-kenya', destination: '/blog/the-theatre-setup', permanent: true },
      { source: '/product/cornley-electrolyte-analyzer', destination: '/product/electrolyte-analyzer-aft-800', permanent: true },
      { source: '/product/autoclave-40-litre', destination: '/product/autoclaves-18l-24l-35l-50l-75l-100l-150l', permanent: true },
      { source: '/product/cpap-machine-accessories-masks-tubing-humidifier', destination: '/product/cpap-machine', permanent: true },
      { source: '/product/c-peptide-immunoassay-reagent', destination: '/category/immunoassay-reagents', permanent: true },
      { source: '/product/enzymatic-instrument-detergent', destination: '/category/cssd', permanent: true },
      { source: '/product/aed-trainer', destination: '/product/basic-life-support-training-manikin-cpr-aed', permanent: true },
      { source: '/installations', destination: '/projects', permanent: true },
      { source: '/installations/:slug', destination: '/project/:slug', permanent: true },
    ]
  },
  async rewrites() {
    return [
      { source: '/customer-request/get-quote', destination: '/cart/view' },
    ]
  },
  async headers() {
    return [
      {
        source: '/((?!_next/).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
      {
        source: '/account/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/account',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/checkout',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/_next/static/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/logo.png',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/icon.png',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/product-placeholder.svg',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
}

export default nextConfig
