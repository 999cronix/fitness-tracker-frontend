// Content-Security-Policy für den fertigen Build: Der Browser lädt und kontaktiert nur, was hier steht.
// Die Adressen kommen aus denselben Variablen wie die App. Im Entwicklungsserver gilt keine Richtlinie.
import type { Plugin } from 'vite'
import { loadEnv } from 'vite'

const originOf = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : null
  } catch {
    return null
  }
}

export function policy(apiUrl: string | undefined, issuer: string | undefined): string {
  const api = originOf(apiUrl) ?? 'http://localhost:8080'
  const okta = originOf(issuer)
  const own = (...more: (string | null)[]) => ["'self'", ...more].filter(Boolean).join(' ')
  return [
    "default-src 'self'",
    "script-src 'self'",
    // Vuetify setzt Farben und Maße über Style-Angaben im Dokument
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src ${own(api, okta)}`,
    // Okta erneuert die Anmeldung teils in einem unsichtbaren Rahmen
    `frame-src ${own(okta)}`,
    `form-action ${own(okta)}`,
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ')
}

export function contentSecurityPolicy(): Plugin {
  let content = ''
  return {
    name: 'content-security-policy',
    apply: 'build',
    configResolved(config) {
      const env = loadEnv(config.mode, config.envDir || config.root)
      content = policy(env.VITE_API_URL, env.VITE_OKTA_ISSUER)
    },
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content },
        injectTo: 'head-prepend',
      },
    ],
  }
}
