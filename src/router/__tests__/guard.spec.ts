// Test für den Router-Guard: geschützte Seiten nur mit Anmeldung.
import { describe, it, expect, vi, beforeEach } from 'vitest'

const authenticated = vi.fn<() => Promise<boolean>>()
vi.mock('@/auth/okta', () => ({
  CALLBACK_PATH: '/login/callback',
  isAuthenticated: () => authenticated(),
}))

describe('Router-Guard', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('leitet ohne Anmeldung zur Login-Seite und merkt sich das Ziel', async () => {
    authenticated.mockResolvedValue(false)
    const { default: router } = await import('../index')
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/')
  })

  it('lässt angemeldete Nutzer auf die Startseite', async () => {
    authenticated.mockResolvedValue(true)
    const { default: router } = await import('../index')
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('home')
  })

  it('die Login-Seite ist ohne Anmeldung erreichbar', async () => {
    authenticated.mockResolvedValue(false)
    const { default: router } = await import('../index')
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('login')
  })
})

describe('Bereiche der App', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it.each(['/plans', '/progress', '/exercises', '/settings'])(
    'schützt %s und merkt sich das Ziel',
    async (path) => {
      authenticated.mockResolvedValue(false)
      const { default: router } = await import('../index')
      await router.push(path)
      expect(router.currentRoute.value.name).toBe('login')
      expect(router.currentRoute.value.query.redirect).toBe(path)
    },
  )

  it('leitet unbekannte Adressen auf die Startseite', async () => {
    authenticated.mockResolvedValue(true)
    const { default: router } = await import('../index')
    await router.push('/gibt-es-nicht')
    expect(router.currentRoute.value.name).toBe('home')
  })

  it('setzt den Seitennamen als Titel im Browser-Tab', async () => {
    authenticated.mockResolvedValue(false)
    const { default: router } = await import('../index')
    await router.push('/login')
    expect(document.title).toBe('Fitness-Tracker')

    authenticated.mockResolvedValue(true)
    await router.push('/plans')
    expect(document.title).toBe('Pläne · Fitness-Tracker')
  })
})
