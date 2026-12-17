import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PlansView from '../PlansView.vue'
import { deletePlan, fetchPlans, savePlan, startPlan } from '@/api/plans'
import { fetchExercises } from '@/api/exercises'
import { saveDraft } from '@/composables/draft'
import { usePlanStartStore } from '@/stores/planStart'

const push = vi.fn<(to: string) => void>()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/auth/okta', () => ({ getUserId: async () => 'u1' }))
vi.mock('@/api/exercises', () => ({
  fetchExercises: vi.fn<() => Promise<unknown>>(),
  createExercise: vi.fn<() => Promise<unknown>>(),
}))
vi.mock('@/api/plans', () => ({
  fetchPlans: vi.fn<() => Promise<unknown>>(),
  savePlan: vi.fn<() => Promise<unknown>>(),
  deletePlan: vi.fn<() => Promise<unknown>>(),
  startPlan: vi.fn<() => Promise<unknown>>(),
}))

const plan = {
  id: 7,
  name: 'Push',
  items: [{ exerciseId: 1, exerciseName: 'Bankdrücken', position: 1, sets: 3 }],
}
const draft = {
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
  ],
}

const inBody = (selector: string) => document.body.querySelector<HTMLElement>(selector)!

async function set(selector: string, value: string) {
  const field = inBody(selector) as HTMLInputElement
  field.value = value
  field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'))
  await flushPromises()
}

async function press(selector: string) {
  inBody(selector).click()
  await flushPromises()
}

async function open() {
  const wrapper = mount(PlansView)
  await flushPromises()
  return wrapper
}

const click = async (wrapper: Awaited<ReturnType<typeof open>>, text: string) => {
  await wrapper
    .findAll('button')
    .find((b) => b.text() === text)!
    .trigger('click')
  await flushPromises()
}

describe('PlansView', () => {
  // Geschlossene Dialoge früherer Tests bleiben sonst im Dokument hängen.
  afterEach(() => {
    document.body.innerHTML = ''
  })

  beforeEach(() => {
    push.mockReset()
    vi.mocked(fetchPlans).mockResolvedValue([structuredClone(plan)])
    vi.mocked(startPlan).mockReset().mockResolvedValue(draft)
    vi.mocked(deletePlan).mockReset().mockResolvedValue(undefined)
    vi.mocked(savePlan).mockReset()
    vi.mocked(fetchExercises).mockResolvedValue([
      { id: 1, name: 'Bankdrücken', category: 'CHEST', custom: false },
      { id: 2, name: 'Rudern', category: 'BACK', custom: false },
    ])
  })

  it('zeigt die Pläne mit ihren Übungen', async () => {
    const wrapper = await open()

    expect(wrapper.text()).toContain('Push')
    expect(wrapper.text()).toContain('Bankdrücken')
    expect(wrapper.text()).toContain('3 Sätze')
  })

  it('startet ein Training und geht zur Startseite', async () => {
    const wrapper = await open()
    await click(wrapper, 'Training starten')

    expect(startPlan).toHaveBeenCalledWith(7)
    expect(usePlanStartStore().take()).toEqual(draft)
    expect(push).toHaveBeenCalledWith('/')
  })

  it('fragt nach, bevor ein angefangenes Training ersetzt wird', async () => {
    saveDraft('u1', {
      date: '2026-12-17',
      note: '',
      sets: [{ exerciseId: 1, weight: '50', reps: '5' }],
    })
    const wrapper = await open()
    await click(wrapper, 'Training starten')

    expect(startPlan).not.toHaveBeenCalled()
    inBody('[data-test="bestaetigen"]').click()
    await flushPromises()
    expect(startPlan).toHaveBeenCalledWith(7)
  })

  it('legt einen neuen Plan mit Übungen in gewählter Reihenfolge an', async () => {
    vi.mocked(savePlan).mockResolvedValue({ ...plan, id: 8, name: 'Beine' })
    const wrapper = await open()
    await click(wrapper, 'Neuer Plan')

    await set('#plan-name', 'Beine')
    await set('#plan-item-0', '1')
    await press('[data-test="position-neu"]')
    await set('#plan-item-1', '2')
    await set('#plan-sets-1', '4')
    await press('[aria-label="Übung 2 nach oben"]')
    await press('[data-test="plan-speichern"]')

    expect(savePlan).toHaveBeenCalledWith(null, 'Beine', [
      { exerciseId: 2, sets: 4 },
      { exerciseId: 1, sets: 3 },
    ])
    expect(wrapper.text()).toContain('Beine')
  })

  it('bearbeitet einen Plan und ersetzt ihn in der Liste', async () => {
    vi.mocked(savePlan).mockResolvedValue({ ...plan, name: 'Oberkörper' })
    const wrapper = await open()
    await click(wrapper, 'Bearbeiten')

    expect((inBody('#plan-name') as HTMLInputElement).value).toBe('Push')
    await set('#plan-name', 'Oberkörper')
    await press('[data-test="plan-speichern"]')

    expect(savePlan).toHaveBeenCalledWith(7, 'Oberkörper', [{ exerciseId: 1, sets: 3 }])
    expect(wrapper.text()).toContain('Oberkörper')
    expect(wrapper.text()).not.toContain('Push')
  })

  it('speichert nicht ohne Name, Übung und gültige Satzanzahl', async () => {
    const wrapper = await open()
    await click(wrapper, 'Neuer Plan')
    await set('#plan-sets-0', '21')
    await press('[data-test="plan-speichern"]')

    expect(savePlan).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Bitte einen Namen eingeben.')
    expect(document.body.textContent).toContain('Bitte eine Übung wählen.')
    expect(document.body.textContent).toContain('1 bis 20 Sätze.')
  })

  it('löscht erst nach Rückfrage', async () => {
    const wrapper = await open()
    await click(wrapper, 'Löschen')
    expect(deletePlan).not.toHaveBeenCalled()

    inBody('[data-test="bestaetigen"]').click()
    await flushPromises()

    expect(deletePlan).toHaveBeenCalledWith(7)
    expect(wrapper.text()).toContain('Noch keine Pläne')
  })
})

describe('PlansView: Fehler', () => {
  beforeEach(() => {
    localStorage.clear()
    push.mockReset()
    vi.mocked(fetchPlans).mockResolvedValue([structuredClone(plan)])
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['Training starten', () => vi.mocked(startPlan).mockRejectedValueOnce(new Error('offline'))],
    ['Bearbeiten', () => vi.mocked(fetchExercises).mockRejectedValueOnce(new Error('offline'))],
  ])('meldet einen Fehler bei "%s"', async (button, fail) => {
    fail()
    const wrapper = await open()
    await click(wrapper, button)

    expect(wrapper.text()).toContain('offline')
    expect(push).not.toHaveBeenCalled()
  })

  it('behält den Plan, wenn das Löschen scheitert', async () => {
    vi.mocked(deletePlan).mockRejectedValueOnce(new Error('offline'))
    const wrapper = await open()
    await click(wrapper, 'Löschen')
    await press('[data-test="bestaetigen"]')

    expect(wrapper.text()).toContain('offline')
    expect(wrapper.text()).toContain('Push')
  })

  it('lässt den Editor offen, wenn das Speichern scheitert', async () => {
    vi.mocked(savePlan).mockRejectedValueOnce(new Error('offline'))
    const wrapper = await open()
    await click(wrapper, 'Bearbeiten')
    await press('[data-test="plan-speichern"]')

    expect(document.body.textContent).toContain('offline')
    expect(document.body.querySelector('#plan-name')).not.toBeNull()
  })

  it('startet im Live-Modus', async () => {
    vi.mocked(startPlan).mockResolvedValueOnce(draft)
    const wrapper = await open()
    await click(wrapper, 'Im Live-Modus')

    expect(push).toHaveBeenCalledWith('/training/live')
  })
})
