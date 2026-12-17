import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PlansView from '../PlansView.vue'
import { deletePlan, fetchPlans, renamePlan, startPlan } from '@/api/plans'
import { saveDraft } from '@/composables/draft'
import { usePlanStartStore } from '@/stores/planStart'

const push = vi.fn<(to: string) => void>()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/auth/okta', () => ({ getUserId: async () => 'u1' }))
vi.mock('@/api/plans', () => ({
  fetchPlans: vi.fn<() => Promise<unknown>>(),
  renamePlan: vi.fn<() => Promise<unknown>>(),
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
  beforeEach(() => {
    push.mockReset()
    vi.mocked(fetchPlans).mockResolvedValue([structuredClone(plan)])
    vi.mocked(startPlan).mockReset().mockResolvedValue(draft)
    vi.mocked(deletePlan).mockReset().mockResolvedValue(undefined)
    vi.mocked(renamePlan).mockReset()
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

  it('benennt um und behält die Positionen', async () => {
    vi.mocked(renamePlan).mockResolvedValue({ ...plan, name: 'Oberkörper' })
    const wrapper = await open()
    await click(wrapper, 'Umbenennen')

    const field = inBody('#plan-name') as HTMLInputElement
    expect(field.value).toBe('Push')
    field.value = 'Oberkörper'
    field.dispatchEvent(new Event('input'))
    inBody('[data-test="name-speichern"]').click()
    await flushPromises()

    expect(renamePlan).toHaveBeenCalledWith(plan, 'Oberkörper')
    expect(wrapper.text()).toContain('Oberkörper')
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
