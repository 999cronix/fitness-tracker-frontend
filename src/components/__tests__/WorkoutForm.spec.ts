// Test für WorkoutForm: fetch wird gemockt, also nicht echt ans Backend geschickt.
// Okta wird ebenfalls gemockt: getAccessToken liefert ein festes Test-Token.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import WorkoutForm from '../WorkoutForm.vue'
import { exercises, jsonResponse, workout } from '@/test/fixtures'

vi.mock('@/auth/okta', () => ({
  getAccessToken: () => 'test-token',
  getUserId: async () => 'u1',
}))

vi.mock('@/api/recommendations', () => ({
  fetchRecommendation: async () => ({
    action: 'INCREASE_WEIGHT',
    weightKg: 62.5,
    targetReps: 8,
    repsMin: 8,
    repsMax: 12,
    reason: 'Test',
    basedOnDate: '2026-10-01',
  }),
}))

// Füllt die Felder des Satzes an Position index (0 = erster Satz).
async function fillSet(
  wrapper: VueWrapper,
  index: number,
  exerciseId: string,
  weight: string,
  reps: string,
) {
  const row = wrapper.findAll('fieldset')[index]!
  await row.get('select').setValue(exerciseId)
  const [weightInput, repsInput] = row.findAll('input')
  await weightInput!.setValue(weight)
  await repsInput!.setValue(reps)
}

describe('WorkoutForm', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('schickt einen POST mit Token und allen Sätzen und meldet die gespeicherte Einheit', async () => {
    const saved = workout(9, '2026-10-24')
    const fetchMock = vi
      .fn<(url: string, init?: RequestInit) => Promise<unknown>>()
      .mockResolvedValue(jsonResponse(201, saved))
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await wrapper.get('#workout-date').setValue('2026-10-24')
    await wrapper.get('#workout-note').setValue('  Push-Tag ')
    await fillSet(wrapper, 0, '1', '60', '8')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Satz hinzufügen')!
      .trigger('click')
    await fillSet(wrapper, 1, '2', '100', '5')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url.endsWith('/workouts')).toBe(true)
    expect(options.method).toBe('POST')
    expect(options.headers).toEqual({
      Authorization: 'Bearer test-token',
      'Content-Type': 'application/json',
    })
    expect(JSON.parse(options.body as string)).toEqual({
      date: '2026-10-24',
      note: 'Push-Tag',
      sets: [
        { exerciseId: 1, weightKg: 60, reps: 8 },
        { exerciseId: 2, weightKg: 100, reps: 5 },
      ],
    })
    expect(wrapper.emitted('created')).toEqual([[saved]])
    // Nach dem Speichern ist wieder genau ein leerer Satz da
    expect(wrapper.findAll('fieldset')).toHaveLength(1)
  })

  it('übernimmt beim neuen Satz Übung und Gewicht vom letzten Satz', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await fillSet(wrapper, 0, '2', '100', '5')
    const addButton = wrapper.findAll('button').find((b) => b.text() === 'Satz hinzufügen')!
    await addButton.trigger('click')

    const second = wrapper.findAll('fieldset')[1]!
    expect((second.get('select').element as HTMLSelectElement).value).toBe('2')
    expect((second.findAll('input')[0]!.element as HTMLInputElement).value).toBe('100')
  })

  it('schickt nichts ab, wenn keine Übung gewählt ist', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>()
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(WorkoutForm, { props: { exercises } })
    const [weightInput, repsInput] = wrapper.get('fieldset').findAll('input')
    await weightInput!.setValue('60')
    await repsInput!.setValue('8')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toBe('Bitte alle Felder korrekt ausfüllen.')
  })

  it('zeigt die Fehlermeldung des Backends, wenn die Antwort 400 ist', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(400)))

    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await fillSet(wrapper, 0, '1', '60', '8')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toBe('Die Eingabe ist ungültig.')
    expect(wrapper.emitted('created')).toBeUndefined()
  })

  it('füllt beim Bearbeiten die Felder vor und schickt einen PUT', async () => {
    const original = workout(4, '2026-10-05', { note: 'Alt' })
    const changed = { ...original, note: 'Neu' }
    const fetchMock = vi
      .fn<(url: string, init?: RequestInit) => Promise<unknown>>()
      .mockResolvedValue(jsonResponse(200, changed))
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(WorkoutForm, { props: { exercises, workout: original } })
    expect(wrapper.text()).toContain('Training bearbeiten')
    expect((wrapper.get('#workout-note').element as HTMLInputElement).value).toBe('Alt')

    await wrapper.get('#workout-note').setValue('Neu')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url.endsWith('/workouts/4')).toBe(true)
    expect(options.method).toBe('PUT')
    expect(JSON.parse(options.body as string).note).toBe('Neu')
    expect(wrapper.emitted('updated')).toEqual([[changed]])
  })

  it('meldet Abbrechen beim Bearbeiten', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises, workout: workout(4, '2026-10-05') } })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Abbrechen')!
      .trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  const input = (wrapper: VueWrapper, index: number) =>
    wrapper.findAll('fieldset')[0]!.findAll('input')[index]!.element as HTMLInputElement

  const click = (wrapper: VueWrapper, label: string) =>
    wrapper.get(`[aria-label="${label}"]`).trigger('click')

  it('nimmt Komma und Punkt beim Gewicht an', async () => {
    const fetchMock = vi
      .fn<(url: string, init?: RequestInit) => Promise<unknown>>()
      .mockResolvedValue(jsonResponse(201, workout(9, '2026-10-24')))
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mount(WorkoutForm, { props: { exercises } })

    await fillSet(wrapper, 0, '1', '62,5', '8')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const body = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string)
    expect(body.sets[0].weightKg).toBe(62.5)
  })

  it('ändert Gewicht um 2,5 und Wiederholungen um 1, nie unter die Grenze', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises } })

    await click(wrapper, 'Satz 1: Gewicht erhöhen')
    await click(wrapper, 'Satz 1: Gewicht erhöhen')
    expect(input(wrapper, 0).value).toBe('5')
    await click(wrapper, 'Satz 1: Gewicht verringern')
    await click(wrapper, 'Satz 1: Gewicht verringern')
    await click(wrapper, 'Satz 1: Gewicht verringern')
    expect(input(wrapper, 0).value).toBe('0')

    await click(wrapper, 'Satz 1: Wiederholungen verringern')
    expect(input(wrapper, 1).value).toBe('1')
    await click(wrapper, 'Satz 1: Wiederholungen erhöhen')
    expect(input(wrapper, 1).value).toBe('2')
  })

  it('dupliziert einen Satz direkt darunter', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await fillSet(wrapper, 0, '2', '100', '5')

    await click(wrapper, 'Satz 1 duplizieren')

    const copy = wrapper.findAll('fieldset')[1]!
    expect((copy.get('select').element as HTMLSelectElement).value).toBe('2')
    expect((copy.findAll('input')[1]!.element as HTMLInputElement).value).toBe('5')
  })

  it('zeigt Hinweise direkt an den falschen Feldern', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await fillSet(wrapper, 0, '1', 'abc', '0')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.text()).toContain('Gewicht von 0 bis 1000 kg.')
    expect(wrapper.text()).toContain('Ganze Zahl von 1 bis 1000.')
    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(2)
  })

  it('behält den Entwurf nach dem Neuladen und löscht ihn nach dem Speichern', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<(url: string, init?: RequestInit) => Promise<unknown>>()
        .mockResolvedValue(jsonResponse(201, workout(9, '2026-10-24'))),
    )
    const first = mount(WorkoutForm, { props: { exercises } })
    await flushPromises()
    await fillSet(first, 0, '1', '60', '8')
    first.unmount()

    const second = mount(WorkoutForm, { props: { exercises } })
    await flushPromises()
    expect(input(second, 0).value).toBe('60')

    await second.get('form').trigger('submit')
    await flushPromises()
    expect(localStorage.getItem('fitness-draft:u1')).toBeNull()
  })

  it('verwirft den Entwurf auf Wunsch', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await flushPromises()
    await fillSet(wrapper, 0, '1', '60', '8')
    expect(localStorage.getItem('fitness-draft:u1')).not.toBeNull()

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Entwurf verwerfen')!
      .trigger('click')

    expect(input(wrapper, 0).value).toBe('')
    expect(localStorage.getItem('fitness-draft:u1')).toBeNull()
  })

  it('legt beim Bearbeiten keinen Entwurf an', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises, workout: workout(4, '2026-10-05') } })
    await flushPromises()
    await wrapper.get('#workout-note').setValue('Neu')

    expect(localStorage.getItem('fitness-draft:u1')).toBeNull()
  })

  it('legt im Dialog eine neue Übung an und wählt sie aus', async () => {
    const created = { id: 7, name: 'Sled Push', category: 'LEGS', custom: true }
    vi.stubGlobal(
      'fetch',
      vi
        .fn<(url: string, init?: RequestInit) => Promise<unknown>>()
        .mockResolvedValue(jsonResponse(201, created)),
    )
    const wrapper = mount(WorkoutForm, { props: { exercises } })

    await click(wrapper, 'Satz 1: Neue Übung')
    await flushPromises()
    const name = document.body.querySelector<HTMLInputElement>('#new-exercise-name')!
    const category = document.body.querySelector<HTMLSelectElement>('#new-exercise-category')!
    name.value = 'Sled Push'
    name.dispatchEvent(new Event('input'))
    category.value = 'LEGS'
    category.dispatchEvent(new Event('change'))
    name.form!.dispatchEvent(new Event('submit', { cancelable: true }))
    await flushPromises()

    expect(wrapper.emitted('exerciseCreated')).toEqual([[created]])
    await wrapper.setProps({ exercises: [...exercises, created as (typeof exercises)[number]] })
    expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('7')
  })

  it('schickt das Kontrollkästchen Aufwärmsatz mit', async () => {
    const fetchMock = vi
      .fn<(url: string, init?: RequestInit) => Promise<unknown>>()
      .mockResolvedValue(jsonResponse(201, workout(9, '2026-10-24')))
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await fillSet(wrapper, 0, '1', '40', '10')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const body = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string)
    expect(body.sets).toEqual([{ exerciseId: 1, weightKg: 40, reps: 10, warmup: true }])
  })

  it('trägt die Empfehlung nur in die Arbeitssätze derselben Übung ein', async () => {
    const wrapper = mount(WorkoutForm, { props: { exercises } })
    await fillSet(wrapper, 0, '1', '20', '10')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    const add = wrapper.findAll('button').find((b) => b.text() === 'Satz hinzufügen')!
    await add.trigger('click')
    await add.trigger('click')
    await fillSet(wrapper, 2, '2', '100', '5')
    await flushPromises()

    // Je Übung erscheint die Empfehlung einmal
    const apply = wrapper.findAll('button').filter((b) => b.text() === 'Übernehmen')
    expect(apply).toHaveLength(2)
    await apply[0]!.trigger('click')

    const values = wrapper.findAll('fieldset').map((row) => {
      const inputs = row.findAll('input[type="text"]')
      return inputs.map((i) => (i.element as HTMLInputElement).value)
    })
    expect(values).toEqual([
      ['20', '10'],
      ['62,5', '8'],
      ['100', '5'],
    ])
  })
})

describe('WorkoutForm mit Plan', () => {
  it('füllt die Sätze aus dem gestarteten Plan vor', async () => {
    const prefill = {
      note: '',
      sets: [
        {
          exerciseId: 1,
          exerciseName: 'Bankdrücken',
          weightKg: 62.5,
          reps: 8,
          warmup: false,
          recommended: true,
        },
        {
          exerciseId: 2,
          exerciseName: 'Kniebeugen',
          weightKg: null,
          reps: null,
          warmup: false,
          recommended: false,
        },
      ],
    }
    const wrapper = mount(WorkoutForm, { props: { exercises, prefill } })
    await flushPromises()

    const values = wrapper
      .findAll('fieldset')
      .map((row) =>
        row.findAll('input[type="text"]').map((i) => (i.element as HTMLInputElement).value),
      )
    expect(values).toEqual([
      ['62,5', '8'],
      ['', ''],
    ])
  })
})
