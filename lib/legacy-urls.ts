/** Old Google-crawled paths that must 301 to the live slug. */
export const LEGACY_PRODUCT_SLUGS: Record<string, string> = {
  '5-part-hematology-analyser': '5-part-hematology-analyser-z50',
  'coagulation-analyzer-sk5002': 'coagulation-analyzer',
  'patient-stretcher': 'patient-stretcher-ordinary',
  'baby-incubator-bb-100standard': 'baby-incubator-bb-100-top-grade',
  'klite-c-electrolyte-analyzer': 'electrolyte-analyzer-aft-800',
  'icu-ventilator': 'ventilator-machine',
}

export function legacyProductPath(slug: string) {
  const key = decodeURIComponent(slug || '').trim().replace(/\/$/, '')
  const next = LEGACY_PRODUCT_SLUGS[key]
  return next ? `/product/${next}` : ''
}
