import { describe, it, expect } from 'vitest'
import { policy } from './csp'

describe('Content-Security-Policy', () => {
  it('erlaubt nur die eigene Seite, das Backend und Okta', () => {
    const csp = policy('https://api.example.com/', 'https://firma.okta.com/oauth2/default')

    expect(csp).toContain("connect-src 'self' https://api.example.com https://firma.okta.com;")
    expect(csp).toContain("frame-src 'self' https://firma.okta.com;")
    expect(csp).toContain("script-src 'self';")
    expect(csp).not.toContain('unsafe-eval')
  })

  it('kommt ohne Okta-Adresse aus', () => {
    expect(policy(undefined, undefined)).toContain("connect-src 'self' http://localhost:8080;")
  })
})
