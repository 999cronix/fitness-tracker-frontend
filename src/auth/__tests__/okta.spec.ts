// Test für die Hilfsfunktionen in auth/okta.ts, ohne echtes Okta.
import { describe, it, expect } from 'vitest'
import { getAccessToken, isAuthenticated, safeRedirectPath, signIn } from '../okta'

describe('safeRedirectPath', () => {
  it('erlaubt Pfade innerhalb der App', () => {
    expect(safeRedirectPath('/')).toBe('/')
    expect(safeRedirectPath('/workouts?x=1')).toBe('/workouts?x=1')
  })

  it('macht aus fremden oder kaputten Zielen die Startseite', () => {
    for (const bad of [
      'https://boese.example',
      '//boese.example',
      '/\\boese.example',
      '',
      undefined,
      42,
      ['/'],
    ]) {
      expect(safeRedirectPath(bad)).toBe('/')
    }
  })
})

describe('ohne Okta-Einstellungen', () => {
  // In den Tests sind VITE_OKTA_ISSUER und VITE_OKTA_CLIENT_ID nicht gesetzt
  it('gilt niemand als angemeldet und es gibt kein Token', async () => {
    expect(await isAuthenticated()).toBe(false)
    expect(getAccessToken()).toBeUndefined()
  })

  it('meldet beim Anmelden einen verständlichen Fehler', async () => {
    await expect(signIn('/')).rejects.toThrow('Okta ist nicht eingerichtet')
  })
})
