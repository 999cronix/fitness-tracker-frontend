// Test für die Seite "Übungen": Liste, Suche, Filter, Anlegen und Löschen.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ExercisesView from '../ExercisesView.vue'
import { jsonResponse } from '@/test/fixtures'

vi.mock('@/auth/okta', () => ({ getAccessToken: () => 'test-token' }))

const list = [
  { id: 1, name: 'Bankdrücken', category: 'CHEST', custom: false },
  { id: 2, name: 'Kniebeugen', category: 'LEGS', custom: false },
  { id: 3, name: 'Sled Push', category: 'LEGS', custom: true },
]

function backend(extra: Record<string, unknown> = {}) {
  return vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>(async (url, init) => {
    const key = `${init?.method ?? 'GET'} ${new URL(url).pathname}`
    if (key in extra) return extra[key]
    if (key === 'GET /exercises') return jsonResponse(200, list)
    return jsonResponse(500)
  })
}

async function open(fetch = backend()) {
  vi.stubGlobal('fetch', fetch)
  const wrapper = mount(ExercisesView)
  await flushPromises()
  return wrapper
}

const names = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[data-test="name"]').map((n) => n.text())

async function create(wrapper: ReturnType<typeof mount>, name: string) {
  await wrapper.get('#exercise-name').setValue(name)
  await wrapper.get('#exercise-category').setValue('ARMS')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('ExercisesView', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('zeigt alle Übungen; nur eigene sind löschbar', async () => {
    const wrapper = await open()

    expect(names(wrapper)).toEqual(['Bankdrücken', 'Kniebeugen', 'Sled Push'])
    const rows = wrapper.findAll('li')
    expect(rows[0]!.text()).toContain('Standard')
    expect(rows[0]!.find('button').exists()).toBe(false)
    expect(rows[2]!.get('button').attributes('aria-label')).toBe('Sled Push löschen')
  })

  it('sucht nach dem Namen und filtert nach Kategorie', async () => {
    const wrapper = await open()

    await wrapper.get('#exercise-search').setValue('  knie ')
    expect(names(wrapper)).toEqual(['Kniebeugen'])

    await wrapper.get('#exercise-search').setValue('')
    await wrapper.get('#exercise-filter').setValue('LEGS')
    expect(names(wrapper)).toEqual(['Kniebeugen', 'Sled Push'])

    await wrapper.get('#exercise-search').setValue('xyz')
    expect(wrapper.text()).toContain('Keine Übung passt zur Suche.')
  })

  it('legt eine Übung an und sortiert sie ein', async () => {
    const created = { id: 4, name: 'Hip Thrust', category: 'ARMS', custom: true }
    const fetch = backend({ 'POST /exercises': jsonResponse(201, created) })
    const wrapper = await open(fetch)

    await create(wrapper, '  Hip Thrust ')

    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string)).toEqual({ name: 'Hip Thrust', category: 'ARMS' })
    expect(names(wrapper)).toEqual(['Bankdrücken', 'Hip Thrust', 'Kniebeugen', 'Sled Push'])
    expect((wrapper.get('#exercise-name').element as HTMLInputElement).value).toBe('')
  })

  it('schickt ohne Namen oder Kategorie nichts ab', async () => {
    const fetch = backend()
    const wrapper = await open(fetch)

    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="alert"]').text()).toContain('Bitte Name und Kategorie angeben.')
    expect(fetch).toHaveBeenCalledOnce()
  })

  it.each([
    [409, 'Eine Übung mit diesem Namen gibt es schon.'],
    [429, 'Du hast die Höchstzahl an eigenen Übungen erreicht.'],
  ])('erklärt Status %i beim Anlegen', async (status, message) => {
    const wrapper = await open(backend({ 'POST /exercises': jsonResponse(status) }))
    await create(wrapper, 'Dips')
    expect(wrapper.get('[role="alert"]').text()).toBe(message)
  })

  async function remove(wrapper: ReturnType<typeof mount>) {
    await wrapper.get('[aria-label="Sled Push löschen"]').trigger('click')
    await flushPromises()
    document.body.querySelector<HTMLElement>('[data-test="bestaetigen"]')!.click()
    await flushPromises()
  }

  it('löscht eine eigene Übung nach Bestätigung', async () => {
    const wrapper = await open(backend({ 'DELETE /exercises/3': jsonResponse(204) }))
    await remove(wrapper)
    expect(names(wrapper)).toEqual(['Bankdrücken', 'Kniebeugen'])
  })

  it('behält eine verwendete Übung und erklärt warum', async () => {
    const wrapper = await open(backend({ 'DELETE /exercises/3': jsonResponse(409) }))
    await remove(wrapper)
    expect(names(wrapper)).toContain('Sled Push')
    expect(wrapper.get('[role="alert"]').text()).toBe('Die Übung wird noch in Trainings verwendet.')
  })

  it('bietet bei einem Ladefehler "Erneut versuchen"', async () => {
    const wrapper = await open(backend({ 'GET /exercises': jsonResponse(500) }))
    expect(wrapper.text()).toContain('Erneut versuchen')
  })
})
