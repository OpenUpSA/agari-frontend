type ServiceUrls = {
  folio: string
  score: string
  song: string
  keycloak: string
}

const prodUrls: ServiceUrls = {
  folio: 'https://folio-ilifu.openup.org.za',
  score: 'https://score-ilifu.openup.org.za',
  song: 'https://song-ilifu.openup.org.za',
  keycloak: 'https://keycloak-ilifu.openup.org.za',
}

const stagingUrls: ServiceUrls = {
  folio: 'https://folio-staging.openup.org.za',
  score: 'https://score-staging.openup.org.za',
  song: 'https://song-staging.openup.org.za',
  keycloak: 'https://keycloak-staging.openup.org.za',
}

const USE_STAGING = false

export const serviceUrls = USE_STAGING ? stagingUrls : prodUrls