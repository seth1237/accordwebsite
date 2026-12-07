/** Seasonal header/OG mark. Inclusive through 5 January 2027, Africa/Nairobi. */
export const SEASONAL_LOGO_UNTIL = '2027-01-05'
export const SEASONAL_LOGO_SRC = '/logo-christmas.png'
export const DEFAULT_LOGO_SRC = '/logo.png'
export const DEFAULT_MARK_SRC = '/logo-only.png'

function nairobiDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function isSeasonalLogoActive(now = new Date()) {
  return nairobiDate(now) <= SEASONAL_LOGO_UNTIL
}

/** Full wordmark used in Open Graph, JSON-LD, admin, and fallbacks. */
export function siteLogoSrc(now = new Date()) {
  return isSeasonalLogoActive(now) ? SEASONAL_LOGO_SRC : DEFAULT_LOGO_SRC
}

/** Compact mark used in the site header. */
export function siteMarkSrc(now = new Date()) {
  return isSeasonalLogoActive(now) ? SEASONAL_LOGO_SRC : DEFAULT_MARK_SRC
}
