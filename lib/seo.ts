import type { Metadata } from 'next'
import { categoryHref, productCategoryHref, productHref, type CatalogProduct } from '@/lib/catalog'
import { ROUTES } from '@/lib/routes'
import { socialProfileUrls, TWITTER_HANDLE } from '@/lib/socials'
import { COMPANY } from '@/lib/utils'

export const DEFAULT_TITLE = 'Accord Medical Supplies Ltd | Medical Equipment Supplier in Kenya'
export const DEFAULT_DESCRIPTION =
  'Accord Medical Supplies Ltd supplies hospital, laboratory and theatre equipment in Kenya. Eldoret office and Nairobi warehouse. We are not Accord Healthcare.'

export function absoluteUrl(path = '/') {
  const suffix = path.startsWith('/') ? path : `/${path}`
  return suffix === '/' ? COMPANY.url : `${COMPANY.url}${suffix}`
}

export function truncateMeta(text: string, max = 158) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

export function pageMetadata({
  title,
  description,
  path,
  image,
  imageType,
  index = true,
  follow,
  absoluteTitle = false,
  type = 'website',
  keywords,
}: {
  title: string
  description: string
  path: string
  image?: string
  imageType?: string
  index?: boolean
  follow?: boolean
  absoluteTitle?: boolean
  type?: 'website' | 'article'
  keywords?: string[]
}): Metadata {
  const url = absoluteUrl(path)
  const desc = truncateMeta(description)
  const ogImage = image
    ? image.startsWith('http')
      ? image
      : absoluteUrl(image)
    : absoluteUrl(COMPANY.logo)
  const ogImages = image
    ? [{ url: ogImage, alt: title, width: 1200, height: 630, type: imageType || 'image/jpeg' }]
    : [{ url: ogImage, alt: title, width: 1024, height: 341 }]
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description: desc,
    keywords: keywords?.length ? keywords : undefined,
    alternates: { canonical: url },
    robots: { index, follow: follow ?? index },
    openGraph: {
      title,
      description: desc,
      url,
      siteName: COMPANY.name,
      locale: 'en_KE',
      type,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      site: `@${TWITTER_HANDLE}`,
      creator: `@${TWITTER_HANDLE}`,
      title,
      description: desc,
      images: [ogImage],
    },
  }
}

export type CategorySeoLink = { label: string; href: string }

export type CategorySeo = {
  title: string
  description: string
  h1: string
  lede: string
  heading: string
  extra?: { title: string; copy: string; links: CategorySeoLink[] }
}

/** Copy mapped from 12-month Search Console queries already sending this site impressions. */
export const CATEGORY_SEO: Record<string, CategorySeo> = {
  laboratory: {
    title: 'Clinical Chemistry Laboratory Equipment in Kenya',
    description:
      'Clinical chemistry laboratory equipment for hospitals in Kenya, including semi-automated and fully automated chemistry analysers, hematology and coagulation. Request a quote.',
    h1: 'Clinical chemistry laboratory equipment',
    lede: 'Clinical chemistry equipment and related analysers for hospital laboratories in Kenya: semi-automated and fully automated biochemistry, dry chemistry, hematology and coagulation.',
    heading: 'Hematology, chemistry and coagulation',
    extra: {
      title: 'Clinical chemistry analysers',
      copy: 'Hospital labs searching for clinical chemistry equipment usually start with a semi-automated clinical chemistry analyser and move to a fully automated biochemistry analyser as sample volume grows. Dry chemistry is listed separately for smaller benches.',
      links: [
        { label: 'Semi-automated clinical chemistry analyser', href: '/product/automated-biochemistry-semi' },
        { label: 'Fully automated biochemistry analyser', href: '/product/automated-biochemistry-analyzer' },
        { label: 'Dry chemistry analyser (SD1)', href: '/product/dry-chemistry-analyzer-sd1' },
      ],
    },
  },
  'diagnostic-products': {
    title: 'Diagnostic Products & Analysers',
    description:
      'Diagnostic analysers and point-of-care equipment for Kenyan laboratories, including immunoassay, blood gas and clinical chemistry systems.',
    h1: 'Diagnostic products',
    lede: 'Immunoassay, blood gas and chemistry systems used by hospital laboratories across Kenya.',
    heading: 'Diagnostic systems in the catalogue',
  },
  furniture: {
    title: 'Hospital Furniture | Beds, Overbed Tables & Cabinets',
    description:
      'Hospital beds, overbed tables, bedside cabinets and ward furniture for facilities in Kenya. Homecare furniture and mobility aids are listed separately.',
    h1: 'Hospital furniture',
    lede: 'Beds, overbed tables, cabinets and ward furniture for hospitals and clinics. This is hospital furniture, not home furniture.',
    heading: 'Beds, tables and ward furniture',
    extra: {
      title: 'Looking for homecare furniture?',
      copy: 'Wheelchairs, walking frames, commodes and other homecare furniture sit in the homecare catalogue, not on this hospital-furniture page.',
      links: [{ label: 'Homecare furniture and mobility aids', href: '/category/homecare' }],
    },
  },
  maternity: {
    title: 'Maternity Equipment | Delivery Beds & Newborn Care',
    description:
      'Electric delivery beds, obstetric couches, baby incubators and infant warmers for maternity units in Kenya.',
    h1: 'Maternity equipment',
    lede: 'Delivery beds, obstetric couches and newborn-care equipment for maternity wards.',
    heading: 'Delivery and newborn care',
  },
  'theatre-intensive-care-unit': {
    title: 'ICU Machines & Theatre Equipment in Kenya',
    description:
      'ICU machines, patient monitors, ventilators, operating tables and theatre equipment for hospitals in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Theatre and ICU machines',
    lede: 'ICU machines and theatre equipment for Kenyan hospitals: patient monitors, ventilators, operating tables, suction and related critical-care systems.',
    heading: 'Theatre, ICU and critical care',
    extra: {
      title: 'Operating theatre setup',
      copy: 'If you are specifying a new theatre, start with the equipment list on the operating theatre setup guide, then browse tables, lights, anaesthesia and monitors below.',
      links: [{ label: 'Operating theatre setup and installation', href: '/blog/the-theatre-setup' }],
    },
  },
  'medical-training-materials': {
    title: 'Medical Training Manikins & Adult CPR Models in Kenya',
    description:
      'Manikins for medical training, including adult CPR manikins and nursing models, for medical schools and hospital programmes in Kenya. Request a quote.',
    h1: 'Medical training manikins',
    lede: 'Adult manikins, CPR training models, AED trainers and nursing manikins for medical schools and hospital education teams in Kenya.',
    heading: 'Manikins and training models',
    extra: {
      title: 'AED trainer',
      copy: 'CPR courses that need an AED training device are quoted with the basic life support manikin that includes an AED trainer, not the clinical defibrillator.',
      links: [
        { label: 'CPR manikin with AED trainer', href: '/product/basic-life-support-training-manikin-cpr-aed' },
        { label: 'Clinical AED', href: '/product/aed' },
      ],
    },
  },
  'rapid-test-kits': {
    title: 'Rapid Test Kits in Kenya',
    description:
      'Rapid test kits and diagnostic testing kits for hospitals, clinics and laboratories in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Rapid test kits',
    lede: 'Rapid test kits and related testing kits used by hospitals, clinics and screening programmes in Kenya.',
    heading: 'Diagnostic rapid tests',
  },
  homecare: {
    title: 'Homecare Furniture & Mobility Aids in Kenya',
    description:
      'Homecare furniture and mobility aids in Kenya: wheelchairs, walking frames, crutches, commodes and related home-care equipment. Request a quote.',
    h1: 'Homecare furniture and mobility aids',
    lede: 'Homecare furniture and mobility equipment for patients and outpatient programmes in Kenya, including wheelchairs, walking frames, crutches and commodes.',
    heading: 'Mobility and home care',
  },
  imaging: {
    title: 'Radiology Supplies & Imaging Equipment in Kenya',
    description:
      'Radiology supplies, diagnostic ultrasound including renal Doppler studies, C-arm and digital X-ray systems for hospitals in Kenya. Request a quote.',
    h1: 'Radiology and diagnostic ultrasound',
    lede: 'Radiology supplies and imaging equipment for Kenyan hospitals: diagnostic ultrasound (including abdominal, obstetric and renal Doppler studies), C-arm X-ray and digital radiography.',
    heading: 'Ultrasound and X-ray',
    extra: {
      title: 'Color Doppler ultrasound',
      copy: 'Renal, carotid and arterial Doppler scans are quoted on a diagnostic color Doppler ultrasound with the matching probes, not a separate “renal Doppler” SKU. The QBit 7 is the cart system listed for vascular colour flow.',
      links: [
        { label: 'Color Doppler ultrasound (QBit 7)', href: '/product/ultrasound-machine-qbit-7' },
        { label: 'Danus 10 ultrasound machine', href: '/product/ultrasound-machine-danus-10' },
        { label: 'QBit 5 ultrasound, 3 probes', href: '/product/ultrasound-machine-3-probes-qbit-5' },
      ],
    },
  },
  renal: {
    title: 'Renal Equipment | Dialysis Chairs',
    description:
      'Electric dialysis chairs and renal-care equipment for dialysis units in Kenya.',
    h1: 'Renal equipment',
    lede: 'Dialysis chairs and related equipment for renal units.',
    heading: 'Dialysis and renal care',
  },
  cssd: {
    title: 'CSSD Equipment in Kenya',
    description:
      'CSSD equipment, steam autoclaves and instrument-cleaning supplies for hospital sterile departments in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'CSSD equipment',
    lede: 'CSSD equipment for hospital sterile-supply teams in Kenya, including autoclaves, steam sterilizers and related consumables.',
    heading: 'Sterile supply',
    extra: {
      title: 'Autoclaves and instrument cleaning',
      copy: 'Clinics searching for a 40 litre autoclave are quoted on the 18–150 litre steam sterilizer range (35L and 50L sit around that size). Enzymatic detergent for surgical instrument pre-cleaning is quoted with CSSD consumables.',
      links: [
        { label: '18–150 litre autoclaves', href: '/product/autoclaves-18l-24l-35l-50l-75l-100l-150l' },
        { label: '200L CSSD autoclave', href: '/product/200l-cssd-autoclave' },
      ],
    },
  },
  'immunoassay-reagents': {
    title: 'Immunoassay Reagents Kenya | Accord Medical Supplies',
    description:
      'Immunoassay reagents for chemiluminescence analysers in Kenya, including C-peptide and related assays. Request a quote with controls and support.',
    h1: 'Immunoassay reagents',
    lede: 'Reagents for chemiluminescence immunoassay analysers used in Kenyan hospital laboratories, including C-peptide and related assays. Request a quote for packs, controls and analyser match.',
    heading: 'Assay reagents',
    extra: {
      title: 'C-peptide and CLIA reagents',
      copy: 'C-peptide immunoassay reagent is quoted against the chemiluminescence analyser already on the bench. Send the analyser model with the request.',
      links: [
        { label: 'Lamuno Pro immunoassay analyser', href: '/product/lamuno-pro-immunoassay-analyzer' },
        { label: 'Fully automated CLIA analyser', href: '/product/fully-automated-chemiluminescence-immunoassay-analyzer-exi1800' },
      ],
    },
  },
  'electrolyte-analyzer-reagents': {
    title: 'Electrolyte Reagents Kenya | Accord Medical Supplies',
    description:
      'Electrolyte reagent packs for Cornley and related ISE analysers in Kenya. Request a quote for Na, K and Cl packs and service support.',
    h1: 'Electrolyte analyser reagents',
    lede: 'Reagent packs for electrolyte analysers used in Kenyan laboratories, including Cornley ISE packs for Na, K and Cl.',
    heading: 'Reagent packs',
    extra: {
      title: 'Cornley electrolyte reagents',
      copy: 'Match the pack to the analyser. The AFT-800 Cornley electrolyte analyser is listed with Cornley and generic electrolyte packs.',
      links: [
        { label: 'Cornley electrolyte analyser', href: '/product/electrolyte-analyzer-aft-800' },
        { label: 'Cornley reagent pack', href: '/product/cornley-reagent-pack' },
        { label: 'Electrolyte pack', href: '/product/electrolyte-pack' },
      ],
    },
  },
  dental: {
    title: 'Dental Equipment | Chairs & X-ray',
    description:
      'Dental chairs, dental X-ray units and clinic equipment for Kenyan dental practices.',
    h1: 'Dental equipment',
    lede: 'Chairs, X-ray units and clinic equipment for dental practices.',
    heading: 'Dental chairs and imaging',
  },
  'cold-chain': {
    title: 'Medical Cold Chain | Fridges & Freezers',
    description:
      'Blood bank refrigerators, medical freezers and cold-chain storage for laboratories and pharmacies in Kenya.',
    h1: 'Cold chain equipment',
    lede: 'Medical refrigerators and freezers for blood banks, pharmacies and laboratories.',
    heading: 'Fridges, freezers and blood storage',
  },
  engineering: {
    title: 'Biomedical Engineering Equipment',
    description:
      'Biomedical engineering tools and support equipment from Accord Medical Supplies in Kenya.',
    h1: 'Engineering equipment',
    lede: 'Tools and equipment used by biomedical engineering teams.',
    heading: 'Biomedical engineering',
  },
}

export function categorySeo(slug: string, name: string): CategorySeo {
  return (
    CATEGORY_SEO[slug] || {
      title: `${name} | Medical Equipment Kenya`,
      description: `${name} from Accord Medical Supplies Ltd for hospitals and clinics in Kenya. Browse the catalogue and request a quote.`,
      h1: name,
      lede: `${name} currently listed for hospitals and clinics in Kenya.`,
      heading: `Products in ${name}`,
    }
  )
}

export type ProductSnippetSeo = {
  title: string
  description: string
  h1: string
  lede: string
  keywords?: string
  related?: CategorySeoLink[]
}

/** Search Console product URLs with impressions and 0 CTR. Admin seoTitle / seoDescription still win. */
export const PRODUCT_SNIPPET_SEO: Record<string, ProductSnippetSeo> = {
  thermorolls: {
    title: 'Thermorolls in Kenya | Accord Medical Supplies',
    description:
      'Thermorolls for ECG and medical printers used in hospitals and clinics in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Thermorolls',
    lede: 'Thermorolls are thermal paper rolls for ECG machines and other medical printers in Kenyan hospitals and clinics. Request a quote for pack sizes and availability.',
  },
  'lamuno-pro-immunoassay-analyzer': {
    title: 'Lamuno Pro Immunoassay Analyser in Kenya | Accord Medical Supplies',
    description:
      'Lamuno Pro immunoassay analyser for CLIA testing in hospital laboratories in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Lamuno Pro immunoassay analyser',
    lede: 'The Lamuno Pro is a CLIA immunoassay analyser used in hospital laboratories in Kenya. Request a quote for assay menu, installation and reagent supply.',
    related: [
      {
        label: 'Lamuno Pro insight for Kenyan labs',
        href: '/post/lamuno-pro-immunoassay-analyzer-advanced-clia-testing-for-kenyan-labs',
      },
      { label: 'Laboratory equipment', href: '/category/laboratory' },
    ],
  },
  'automated-biochemistry-semi': {
    title: 'Semi-Automated Clinical Chemistry Analyser in Kenya | Accord Medical Supplies',
    description:
      'Semi-automated clinical chemistry analyser for hospital laboratories in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Semi-automated clinical chemistry analyser',
    lede: 'This semi-automated clinical chemistry analyser is listed for hospital laboratories in Kenya. Request a quote for throughput, reagents, installation and after-sales support.',
    related: [
      { label: 'Fully automated biochemistry analyser', href: '/product/automated-biochemistry-analyzer' },
      { label: 'Clinical chemistry laboratory equipment', href: '/category/laboratory' },
    ],
  },
  'automated-biochemistry-analyzer': {
    title: 'Fully Automated Clinical Chemistry Analyser in Kenya | Accord Medical Supplies',
    description:
      'Fully automated clinical chemistry analyser for hospital laboratories in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Fully automated clinical chemistry analyser',
    lede: 'A fully automated biochemistry analyser for clinical chemistry work in Kenyan hospital labs. Request a quote when sample volume has outgrown a semi-automated system.',
    related: [
      { label: 'Semi-automated clinical chemistry analyser', href: '/product/automated-biochemistry-semi' },
      { label: 'Clinical chemistry laboratory equipment', href: '/category/laboratory' },
    ],
  },
  'c-arm-x-ray-machine-plx-c7600': {
    title: 'C-arm X-ray Machine in Kenya | Accord Medical Supplies',
    description:
      'C-arm X-ray machine for theatre and radiology departments in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'C-arm X-ray machine',
    lede: 'This C-arm X-ray machine is listed for theatre and radiology use in Kenyan hospitals. Request a quote for specification, installation and availability.',
  },
  'implant-removal-set': {
    title: 'Implant Removal Set in Kenya | Accord Medical Supplies',
    description:
      'Implant removal set for orthopaedic theatre use in hospitals in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Implant removal set',
    lede: 'An implant removal set for orthopaedic theatre teams in Kenya. Request a quote for the instrument configuration held in the Nairobi warehouse.',
  },
  'dental-condenser': {
    title: 'Dental Condenser in Kenya | Accord Medical Supplies',
    description:
      'Dental condenser for restorative dentistry in clinics and hospitals in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Dental condenser',
    lede: 'A dental condenser for restorative work in Kenyan dental clinics. Request a quote for availability and related dental instruments.',
  },
  'nitrous-cylinder': {
    title: 'Nitrous Oxide Cylinder in Kenya | Accord Medical Supplies',
    description:
      'Nitrous oxide cylinder and tank supply for hospitals and clinics in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Nitrous oxide cylinder',
    lede: 'Nitrous oxide cylinders and tanks for hospital and clinic use in Kenya. Request a quote for cylinder size, handling and delivery.',
  },
  'mortuary-dead-body-transfer-trolley-with-shelf': {
    title: 'Mortuary Trolley in Kenya | Accord Medical Supplies',
    description:
      'Mortuary trolley with shelf for hospital and mortuary transfer in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Mortuary trolley',
    lede: 'A mortuary trolley with a shelf for transferring the deceased in Kenyan hospitals and mortuaries. Request a quote for the model in stock.',
  },
  'ultrasound-machine-danus-10': {
    title: 'Danus 10 Ultrasound Machine in Kenya | Accord Medical Supplies',
    description:
      'Danus 10 ultrasound machine for diagnostic imaging in hospitals and clinics in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Danus 10 ultrasound machine',
    lede: 'The Danus 10 is a diagnostic ultrasound machine listed for hospitals and clinics in Kenya. Request a quote for probes, installation and training.',
  },
  'portable-dr-x-ray-machine': {
    title: 'Portable DR X-ray Machine in Kenya | Accord Medical Supplies',
    description:
      'Portable DR X-ray machine for hospitals and clinics in Kenya. Request a quote from Accord Medical Supplies.',
    h1: 'Portable DR X-ray machine',
    lede: 'A portable digital radiography X-ray machine for hospitals and clinics in Kenya. Request a quote for specification and installation.',
  },
  'ultrasound-machine-qbit-7': {
    title: 'Color Doppler Ultrasound Machine Kenya | Accord Medical',
    description:
      'Color Doppler ultrasound machine in Kenya for renal, carotid and arterial scans. Nairobi stock, installation and support. Request a quote.',
    h1: 'Color Doppler ultrasound machine',
    lede:
      'The QBit 7 is a cart-based color Doppler ultrasound diagnostic system for Kenyan hospitals and clinics. Colour flow (CFM) is listed for vascular work, including renal, carotid and arterial studies, with probes and installation quoted from the Nairobi warehouse.',
    keywords:
      'color doppler ultrasound diagnostic instrument in kenya, renal doppler ultrasound, carotid doppler ultrasound, arterial doppler ultrasound, color doppler ultrasound kenya',
    related: [
      { label: 'Imaging and diagnostic ultrasound', href: '/category/imaging' },
      { label: 'Danus 10 ultrasound', href: '/product/ultrasound-machine-danus-10' },
      { label: 'QBit 5, 3 probes', href: '/product/ultrasound-machine-3-probes-qbit-5' },
    ],
  },
  'electrolyte-analyzer-aft-800': {
    title: 'Cornley Electrolyte Analyzer Kenya | Accord Medical',
    description:
      'Cornley electrolyte analyzer for Na, K and Cl testing in Kenya. Compact ISE unit with reagent packs and service support.',
    h1: 'Cornley electrolyte analyzer',
    lede:
      'The AFT-800 is the Cornley electrolyte analyzer listed for Kenyan laboratories: ISE testing for sodium, potassium and chloride, with matching reagent packs and after-sales support.',
    keywords: 'cornley electrolyte analyzer, electrolyte analyzer kenya, electrolyte reagent',
    related: [
      { label: 'Cornley reagent pack', href: '/product/cornley-reagent-pack' },
      { label: 'Electrolyte pack', href: '/product/electrolyte-pack' },
      { label: 'Electrolyte analyser reagents', href: '/category/electrolyte-analyzer-reagents' },
    ],
  },
  'cornley-reagent-pack': {
    title: 'Cornley Electrolyte Reagent Pack Kenya | Accord Medical',
    description:
      'Cornley electrolyte reagent packs for ISE analysers in Kenya. Request a quote for Na, K and Cl packs and analyser match.',
    h1: 'Cornley electrolyte reagent pack',
    lede:
      'Cornley reagent packs for electrolyte analysers used in Kenyan labs. Quote the analyser model so sales can match Na, K and Cl packs.',
    keywords: 'electrolyte reagent, cornley electrolyte analyzer, electrolyte analyzer kenya',
    related: [
      { label: 'Cornley electrolyte analyser', href: '/product/electrolyte-analyzer-aft-800' },
      { label: 'Electrolyte pack', href: '/product/electrolyte-pack' },
    ],
  },
  'electrolyte-pack': {
    title: 'Electrolyte Reagent Pack Kenya | Accord Medical',
    description:
      'Electrolyte reagent packs for ISE analysers in Kenya. Request a quote for sodium, potassium and chloride testing supplies.',
    h1: 'Electrolyte reagent pack',
    lede: 'Electrolyte reagent packs for laboratory ISE analysers in Kenya. Request a quote with the analyser model.',
    keywords: 'electrolyte reagent, electrolyte analyzer kenya',
    related: [{ label: 'Cornley electrolyte analyser', href: '/product/electrolyte-analyzer-aft-800' }],
  },
  'autoclaves-18l-24l-35l-50l-75l-100l-150l': {
    title: '40 Litre Autoclave in Kenya | Accord Medical',
    description:
      '40 litre steam autoclave sterilizer for clinics and dental practices. Delivery, installation and support across Kenya.',
    h1: '40 litre autoclave',
    lede:
      'This steam autoclave range covers 18–150 litre chambers for clinics, dental practices and CSSD. Facilities searching for a 40 litre autoclave are usually quoted on the 35L or 50L size, with installation and support across Kenya.',
    keywords: 'autoclave 40 litre, 40l autoclave kenya, steam sterilizer kenya, cssd equipment',
    related: [
      { label: 'CSSD equipment', href: '/category/cssd' },
      { label: '200L CSSD autoclave', href: '/product/200l-cssd-autoclave' },
    ],
  },
  'cpap-machine': {
    title: 'CPAP Parts & Accessories Kenya | Accord Medical',
    description:
      'CPAP masks, tubing, humidifiers and filters in Kenya. Nationwide delivery from our Nairobi warehouse.',
    h1: 'CPAP machine, masks and accessories',
    lede:
      'CPAP machines for Kenyan facilities are quoted with masks, tubing, humidifiers and filters. Nationwide delivery from the Nairobi warehouse. Request a quote for the machine and replacement parts together.',
    keywords: 'cpap parts near me, cpap accessories kenya, cpap mask kenya',
    related: [
      { label: 'Vayu CPAP machine', href: '/product/vayu-cpap-machine' },
      { label: 'Homecare equipment', href: '/category/homecare' },
    ],
  },
  'basic-life-support-training-manikin-cpr-aed': {
    title: 'AED Trainer for CPR Training Kenya | Accord Medical',
    description:
      'AED trainer with voice prompts for CPR and first aid courses. Pairs with training manikins. Available in Kenya.',
    h1: 'AED trainer for CPR training',
    lede:
      'This basic life support manikin is supplied with an AED trainer for CPR and first aid courses in Kenya. Voice-prompt AED training is quoted with the manikin, separate from a clinical defibrillator.',
    keywords: 'aed trainer, aed training device kenya, cpr training equipment',
    related: [
      { label: 'Medical training manikins', href: '/category/medical-training-materials' },
      { label: 'Clinical AED', href: '/product/aed' },
    ],
  },
}

export function productSnippetSeo(product: Pick<CatalogProduct, 'slug'>) {
  return PRODUCT_SNIPPET_SEO[product.slug]
}

export function productSeoKeywords(product: CatalogProduct) {
  return product.seo?.seoKeywords || product.seo?.focusKeyword || productSnippetSeo(product)?.keywords || ''
}

export function productSeoTitle(product: CatalogProduct) {
  const admin = product.seo?.seoTitle?.trim()
  if (admin) return { title: admin, absolute: true }
  const mapped = productSnippetSeo(product)
  if (mapped) return { title: mapped.title, absolute: true }
  return { title: product.name, absolute: false }
}

export function productMetaDescription(product: CatalogProduct) {
  if (product.seo?.seoDescription) return truncateMeta(product.seo.seoDescription)
  const mapped = productSnippetSeo(product)
  if (mapped) return truncateMeta(mapped.description)
  if (product.description) return truncateMeta(product.description)
  const brand = product.manufacturer ? `${product.manufacturer} ` : ''
  const category = product.categoryName || 'medical equipment'
  return truncateMeta(
    `${brand}${product.name} from Accord Medical Supplies. ${category} for hospitals and clinics in Kenya. Request a quote.`,
  )
}

export function productImageAlt(product: Pick<CatalogProduct, 'name' | 'categoryName' | 'seo'>, index?: number) {
  if (product.seo?.imageAlt) {
    return typeof index === 'number' && index > 0 ? `${product.seo.imageAlt}, photo ${index + 1}` : product.seo.imageAlt
  }
  const category = product.categoryName ? ` — ${product.categoryName}` : ''
  if (typeof index === 'number' && index > 0) return `${product.name}${category}, photo ${index + 1}`
  return `${product.name}${category}`
}

export type BreadcrumbCrumb = { name: string; path: string }

function breadcrumbItemUrl(path: string) {
  return path === '/' ? `${COMPANY.url}/` : absoluteUrl(path)
}

function withoutContext<T extends Record<string, unknown>>(node: T) {
  const { '@context': _context, ...rest } = node
  return rest
}

/** Visible trail and JSON-LD share this path: Home › Products › category › product. */
export function productBreadcrumbItems(
  product: Pick<CatalogProduct, 'name' | 'slug' | 'id' | 'categoryId' | 'categoryName'>,
): BreadcrumbCrumb[] {
  const crumbs: BreadcrumbCrumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Products', path: ROUTES.products },
  ]
  if (product.categoryName) {
    crumbs.push({ name: product.categoryName, path: productCategoryHref(product) })
  }
  crumbs.push({ name: product.name, path: productHref(product) })
  return crumbs
}

export function breadcrumbJsonLd(items: BreadcrumbCrumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: breadcrumbItemUrl(crumb.path),
    })),
  }
}

export function productJsonLd(product: CatalogProduct, showPrices: boolean) {
  const url = absoluteUrl(productHref(product))
  const images = (product.images.length ? product.images : [product.image]).filter(Boolean) as string[]
  const imageUrls = (images.length ? images : [COMPANY.logo]).map((src) => (src.startsWith('http') ? src : absoluteUrl(src)))
  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    url,
    priceCurrency: 'KES',
    availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    seller: {
      '@type': 'Organization',
      '@id': `${COMPANY.url}/#organization`,
      name: COMPANY.name,
      url: COMPANY.url,
    },
    itemCondition: 'https://schema.org/NewCondition',
  }
  if (showPrices && product.price > 0) offer.price = product.price
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: productMetaDescription(product),
    sku: product.id,
    image: imageUrls,
    brand: {
      '@type': 'Brand',
      name: product.manufacturer || COMPANY.name,
    },
    url,
    mainEntityOfPage: url,
    offers: offer,
  }
  if (product.categoryName) node.category = product.categoryName
  if (product.manufacturer) {
    node.manufacturer = { '@type': 'Organization', name: product.manufacturer }
  }
  return node
}

/** Product template graph. Organization / LocalBusiness is emitted once in the root layout. */
export function productPageJsonLd(product: CatalogProduct, showPrices: boolean) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      withoutContext(productJsonLd(product, showPrices)),
      withoutContext(breadcrumbJsonLd(productBreadcrumbItems(product))),
    ],
  }
}

export function articleJsonLd(input: { title: string; description: string; path: string; date: string; image?: string }) {
  const image = input.image
    ? input.image.startsWith('http')
      ? input.image
      : absoluteUrl(input.image)
    : undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    datePublished: input.date,
    image: image ? [image] : undefined,
    author: { '@type': 'Organization', name: COMPANY.name, url: COMPANY.url },
    publisher: { '@id': `${COMPANY.url}/#organization` },
    mainEntityOfPage: absoluteUrl(input.path),
  }
}

export function organizationJsonLd() {
  const eldoret = {
    '@type': 'PostalAddress',
    streetAddress: 'Aico Plaza, second floor, room number 8',
    addressLocality: 'Eldoret',
    addressRegion: 'Uasin Gishu',
    addressCountry: 'KE',
  }
  const nairobi = {
    '@type': 'PostalAddress',
    streetAddress: 'Unicorn Sales & Services Godowns, Warehouse No. 16, Baba Dogo Road',
    addressLocality: 'Nairobi',
    addressCountry: 'KE',
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'MedicalBusiness', 'LocalBusiness'],
        '@id': `${COMPANY.url}/#organization`,
        name: COMPANY.name,
        legalName: COMPANY.name,
        alternateName: ['Accord Medical Supplies', 'Accord Medical Supplies Limited', 'Accord Medical'],
        url: COMPANY.url,
        logo: absoluteUrl(COMPANY.logo),
        image: absoluteUrl(COMPANY.logo),
        email: COMPANY.email,
        telephone: [COMPANY.phone, COMPANY.phoneSecondary],
        sameAs: socialProfileUrls(),
        description: DEFAULT_DESCRIPTION,
        foundingLocation: eldoret,
        address: [eldoret, nairobi],
        areaServed: { '@type': 'Country', name: 'Kenya' },
        openingHours: ['Mo-Fr 08:00-17:00', 'Sa 09:00-12:00'],
        priceRange: '$$',
        department: [
          {
            '@type': 'LocalBusiness',
            name: `${COMPANY.shortName} Eldoret office`,
            address: eldoret,
            telephone: COMPANY.phone,
          },
          {
            '@type': 'LocalBusiness',
            name: `${COMPANY.shortName} Nairobi warehouse`,
            address: nairobi,
            telephone: COMPANY.phoneSecondary,
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${COMPANY.url}/#website`,
        url: COMPANY.url,
        name: COMPANY.name,
        inLanguage: 'en-KE',
        publisher: { '@id': `${COMPANY.url}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${COMPANY.url}/products?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  }
}

export const HOME_TOPIC_LINKS = [
  { href: '/category/laboratory', label: 'Laboratory' },
  { href: '/category/diagnostic-products', label: 'Diagnostics' },
  { href: '/category/furniture', label: 'Hospital furniture' },
  { href: '/category/maternity', label: 'Maternity' },
  { href: '/category/theatre-intensive-care-unit', label: 'Theatre & ICU' },
  { href: '/category/medical-training-materials', label: 'Training manikins' },
  { href: '/biomedical-engineering-services.html', label: 'Biomedical services' },
] as const

export function relatedCategoryLinks(slug: string) {
  return HOME_TOPIC_LINKS.filter((link) => link.href !== categoryHref({ slug }))
}
