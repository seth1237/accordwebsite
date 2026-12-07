import Image from 'next/image'
import Link from 'next/link'
import { isSeasonalLogoActive, siteMarkSrc } from '@/lib/site-logo'
import { COMPANY } from '@/lib/utils'

export function Logo() {
  const seasonal = isSeasonalLogoActive()
  return (
    <Link href="/" className="logo" aria-label={`${COMPANY.name} home`}>
      <Image
        src={siteMarkSrc()}
        alt={`${COMPANY.name} — ${COMPANY.tagline}`}
        width={300}
        height={100}
        priority
        className={seasonal ? 'logo-img logo-img-seasonal' : 'logo-img'}
      />
    </Link>
  )
}
