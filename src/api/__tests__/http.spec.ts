// Test für apiRequest: deutsche Meldungen, abgelaufene Anmeldung und das Aufwecken des Servers.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { apiRequest, onUnauthorized, wakeServer, RETRY_DELAY_MS, SLOW_AFTER_MS } from '../http'
import { useUiStore } from '@/stores/ui'
import { jsonResponse } from '@/test/fixtures'

vi.mock('@/auth/okta', () => ({ getAccessToken: () => 'test-token' }))

type FetchMock = (url: string, init?: RequestInit) => Promise<unknown>

describe('apiRequest', () => {
  beforeEach(() => vi.useFakeTimers())

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    onUnauthorized(() => {})
  })

  it.each([
    [400, 'Die Eingabe ist ungültig.'],
    [403, 'Das ist nicht erlaubt.'],
    [404, 'Der Eintrag wurde nicht gefunden.'],
    [429, 'Das Limit ist erreicht.'],
    [500, 'Bitte später erneut versuchen.'],
  ])('meldet Status %i auf Deutsch', async (status, message) => {
    vi.stubGlobal('fetch', vi.fn<FetchMock>().mockResolvedValue(jsonResponse(status)))
    await expect(apiRequest('/workouts')).rejects.toThrow(message)
  })

  it('zeigt die Meldung des Backends, wenn es eine mitschickt', async () => {
    const body = { status: 409, message: 'Die Übung wird noch verwendet.' }
    vi.stubGlobal('fetch', vi.fn<FetchMock>().mockResolvedValue(jsonResponse(409, body)))
    await expect(apiRequest('/exercises/1', 'DELETE')).rejects.toThrow(body.message)
  })

  it('führt bei 401 zur Anmeldung', async () => {
    const handler = vi.fn<() => void>()
    onUnauthorized(handler)
    vi.stubGlobal('fetch', vi.fn<FetchMock>().mockResolvedValue(jsonResponse(401)))

    await expect(apiRequest('/workouts')).rejects.toThrow('Du bist nicht mehr angemeldet.')
    expect(handler).toHaveBeenCalledOnce()
  })

  it('zeigt den Aufwach-Hinweis, wenn eine Antwort länger als 5 Sekunden braucht', async () => {
    let answer: (value: unknown) => void = () => {}
    vi.stubGlobal(
      'fetch',
      vi.fn<FetchMock>(() => new Promise((resolve) => (answer = resolve))),
    )
    const ui = useUiStore()
    const request = apiRequest('/workouts')

    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS - 1)
    expect(ui.waking).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(ui.waking).toBe(true)

    answer(jsonResponse(200, []))
    await request
    expect(ui.waking).toBe(false)
  })

  it('wiederholt lesende Anfragen, bis der Server da ist', async () => {
    const fetch = vi
      .fn<FetchMock>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(503))
      .mockResolvedValue(jsonResponse(200, []))
    vi.stubGlobal('fetch', fetch)
    const request = apiRequest('/workouts')

    await vi.advanceTimersByTimeAsync(0)
    expect(useUiStore().waking).toBe(true)
    await vi.advanceTimersByTimeAsync(2 * RETRY_DELAY_MS)

    await expect(request).resolves.toMatchObject({ status: 200 })
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(useUiStore().waking).toBe(false)
  })

  it('gibt irgendwann auf und meldet einen Fehler', async () => {
    vi.stubGlobal('fetch', vi.fn<FetchMock>().mockRejectedValue(new TypeError('Failed to fetch')))
    // Den Fehler sofort abfangen, sonst gilt er beim Vorspulen als unbehandelt
    const result = apiRequest('/workouts').catch((error: Error) => error.message)
    await vi.advanceTimersByTimeAsync(20 * RETRY_DELAY_MS)
    expect(await result).toBe('Bitte später erneut versuchen.')
    expect(useUiStore().waking).toBe(false)
  })

  it('wiederholt Speichern nie, damit nichts doppelt angelegt wird', async () => {
    const fetch = vi.fn<FetchMock>().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetch)

    await expect(apiRequest('/workouts', 'POST', {})).rejects.toThrow(
      'Bitte später erneut versuchen.',
    )
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('weckt den Server ohne Token und schluckt Fehler', async () => {
    const fetch = vi.fn<FetchMock>().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetch)

    await expect(wakeServer()).resolves.toBeUndefined()
    expect(fetch.mock.calls[0]![0]).toMatch(/\/health$/)
    expect(fetch.mock.calls[0]![1]).toBeUndefined()
  })
})
