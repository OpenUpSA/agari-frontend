import { getAgariEnv } from '@/runtimeConfig'

type ServiceUrls = {
  /** The AGARI platform API (Django). */
  platform: string
}

// The host names are the platform's live DNS names. They still read "folio"
// because the platform took over the old Folio service's domain; renaming them
// is a DNS/ingress change (agari-stack values), not a code change.
const prodUrls: ServiceUrls = {
  platform: 'https://folio-ilifu.openup.org.za',
}

const stagingUrls: ServiceUrls = {
  platform: 'https://folio-staging.openup.org.za',
}

const getCurrentUrls = () => getAgariEnv() === 'production' ? prodUrls : stagingUrls

export const serviceUrls: ServiceUrls = new Proxy({} as ServiceUrls, {
  get(_, key: keyof ServiceUrls) {
    return getCurrentUrls()[key]
  },
})
