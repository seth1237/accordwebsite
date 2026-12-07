/** Old Google-crawled paths that must 301 to the live slug. */
export const LEGACY_PRODUCT_SLUGS: Record<string, string> = {
  '5-part-hematology-analyser': '5-part-hematology-analyser-z50',
  'coagulation-analyzer-sk5002': 'coagulation-analyzer',
  'patient-stretcher': 'patient-stretcher-ordinary',
  'baby-incubator-bb-100standard': 'baby-incubator-bb-100-top-grade',
  'klite-c-electrolyte-analyzer': 'electrolyte-analyzer-aft-800',
  'icu-ventilator': 'ventilator-machine',
  'color-doppler-ultrasound-machine-renal-carotid-arterial': 'ultrasound-machine-qbit-7',
  'cornley-electrolyte-analyzer': 'electrolyte-analyzer-aft-800',
  'autoclave-40-litre': 'autoclaves-18l-24l-35l-50l-75l-100l-150l',
  'cpap-machine-accessories-masks-tubing-humidifier': 'cpap-machine',
  'aed-trainer': 'basic-life-support-training-manikin-cpr-aed',
}

export function legacyProductPath(slug: string) {
  const key = decodeURIComponent(slug || '').trim().replace(/\/$/, '')
  const next = LEGACY_PRODUCT_SLUGS[key]
  return next ? `/product/${next}` : ''
}
