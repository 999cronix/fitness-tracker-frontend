// Test für HomeView: fetch und Okta werden gemockt.
// Geprüft wird das Laden von Trainings und Übungen, Fehler, Anlegen, Bearbeiten und Löschen.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import HomeView from '../HomeView.vue'
import WorkoutItem from '@/components/WorkoutItem.vue'
import WorkoutForm from '@/components/WorkoutForm.vue'
import { exercises, jsonResponse, workout } from '@/test/fixtures'

vi.mock('@/auth/okta', () => ({
  getAccessToken: () => 'test-token',
}))

// Antwortet je nach Adresse und Methode wie das Backend.
function backend(workouts: unknown[], extra: Record<string, unknown> = {}) {
  return vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>(async (url, init) => {
    const key = `${init?.method ?? 'GET'} ${new URL(url).pathname}`
    if (key in extra) return extra[key]
    if (key === 'GET /workouts') return jsonResponse(200, workouts)
    if (key === 'GET /exercises') return jsonResponse(200, exercises)
    return jsonResponse(500)
  })
}

describe('HomeView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('zeigt die Trainings aus dem Backend', async () => {
    vi.stubGlobal('fetch', backend([workout(2, '2026-10-06'), workout(1, '2026-10-05')]))

    const wrapper = mount(HomeView)
    await flushPromises()

    expect(wrapper.findAllComponents(WorkoutItem)).toHaveLength(2)
    // Das Formular bekommt die Übungen für das Auswahlfeld
    expect(wrapper.getComponent(WorkoutForm).props('exercises')).toEqual(exercises)
  })

  it('zeigt eine Fehlermeldung, wenn das Backend mit 401 antwortet', async () => {
    vi.stubGlobal('fetch', backend([], { 'GET /workouts': jsonResponse(401) }))

    const wrapper = mount(HomeView)
    await flushPromises()

    expect(wrapper.text()).toContain('Du bist nicht mehr angemeldet.')
    expect(wrapper.findComponent(WorkoutForm).exists()).toBe(false)
  })

  it('zeigt "Noch keine Trainings.", wenn das Backend eine leere Liste liefert', async () => {
    vi.stubGlobal('fetch', backend([]))

    const wrapper = mount(HomeView)
    await flushPromises()

    expect(wrapper.text()).toContain('Noch keine Trainings.')
  })

  it('sortiert ein neu gespeichertes Training nach Datum ein', async () => {
    vi.stubGlobal('fetch', backend([workout(2, '2026-10-09'), workout(1, '2026-10-01')]))
    const wrapper = mount(HomeView)
    await flushPromises()

    wrapper.getComponent(WorkoutForm).vm.$emit('created', workout(3, '2026-10-05'))
    await flushPromises()

    const ids = wrapper.findAllComponents(WorkoutItem).map((item) => item.props('workout').id)
    expect(ids).toEqual([2, 3, 1])
  })

  it('öffnet beim Klick auf Bearbeiten das Formular mit dieser Einheit und ersetzt sie nach dem Speichern', async () => {
    // jsdom kann nicht scrollen; ersetzt, damit keine Warnung erscheint
    vi.stubGlobal('scrollTo', vi.fn())
    vi.stubGlobal('fetch', backend([workout(1, '2026-10-05')]))
    const wrapper = mount(HomeView)
    await flushPromises()

    await wrapper.getComponent(WorkoutItem).get('button').trigger('click') // Bearbeiten
    expect(wrapper.getComponent(WorkoutForm).props('workout')?.id).toBe(1)

    wrapper
      .getComponent(WorkoutForm)
      .vm.$emit('updated', workout(1, '2026-10-05', { note: 'Geändert' }))
    await flushPromises()

    expect(wrapper.text()).toContain('Geändert')
    expect(wrapper.getComponent(WorkoutForm).props('workout')).toBeNull()
  })

  // Löschen fragt erst nach; der Dialog hängt am body.
  async function confirmDelete() {
    await flushPromises()
    document.body.querySelector<HTMLElement>('[data-test="bestaetigen"]')!.click()
    await flushPromises()
  }

  it('löscht erst nach der Bestätigung', async () => {
    const fetch = backend([workout(1, '2026-10-05')])
    vi.stubGlobal('fetch', fetch)
    const wrapper = mount(HomeView)
    await flushPromises()

    await wrapper.getComponent(WorkoutItem).findAll('button')[1]!.trigger('click')
    await flushPromises()

    expect(document.body.textContent).toContain('Training löschen?')
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
  })

  it('entfernt ein Training nach erfolgreichem DELETE', async () => {
    vi.stubGlobal(
      'fetch',
      backend([workout(1, '2026-10-05')], { 'DELETE /workouts/1': jsonResponse(204) }),
    )
    const wrapper = mount(HomeView)
    await flushPromises()

    await wrapper.getComponent(WorkoutItem).findAll('button')[1]!.trigger('click') // Löschen
    await confirmDelete()

    expect(wrapper.findAllComponents(WorkoutItem)).toHaveLength(0)
  })

  it('behält das Training und zeigt einen Fehler, wenn das Löschen fehlschlägt', async () => {
    vi.stubGlobal(
      'fetch',
      backend([workout(1, '2026-10-05')], { 'DELETE /workouts/1': jsonResponse(404) }),
    )
    const wrapper = mount(HomeView)
    await flushPromises()

    await wrapper.getComponent(WorkoutItem).findAll('button')[1]!.trigger('click')
    await confirmDelete()

    expect(wrapper.findAllComponents(WorkoutItem)).toHaveLength(1)
    expect(wrapper.text()).toContain('Fehler beim Löschen: Der Eintrag wurde nicht gefunden.')
  })
})

describe('HomeView: Als Plan speichern', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  async function saveAsPlan(response: unknown) {
    const fetch = backend([workout(1, '2026-10-05')], { 'POST /plans/from-workout/1': response })
    vi.stubGlobal('fetch', fetch)
    const wrapper = mount(HomeView)
    await flushPromises()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Als Plan speichern')!
      .trigger('click')
    await flushPromises()
    const field = document.body.querySelector<HTMLInputElement>('#plan-name')!
    field.value = 'Push'
    field.dispatchEvent(new Event('input'))
    document.body.querySelector<HTMLElement>('[data-test="name-speichern"]')!.click()
    await flushPromises()
    return { wrapper, fetch }
  }

  it('schickt den Namen an das Backend', async () => {
    const { wrapper, fetch } = await saveAsPlan(jsonResponse(201, { id: 1, name: 'Push' }))

    const call = fetch.mock.calls.find(([url]) => url.endsWith('/plans/from-workout/1'))!
    expect(JSON.parse(String(call[1]!.body))).toEqual({ name: 'Push' })
    expect(wrapper.text()).not.toContain('Plan nicht gespeichert')
  })

  it('zeigt einen Fehler, wenn das Speichern scheitert', async () => {
    const { wrapper } = await saveAsPlan(jsonResponse(429))

    expect(wrapper.text()).toContain('Plan nicht gespeichert')
  })
})
