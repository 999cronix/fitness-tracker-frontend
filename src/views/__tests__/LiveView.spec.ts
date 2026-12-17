import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import LiveView from '../LiveView.vue'
import { fetchExercises } from '@/api/exercises'
import { createWorkout } from '@/api/workouts'
import { usePlanStartStore } from '@/stores/planStart'

const push = vi.fn<(to: string) => void>()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/auth/okta', () => ({ getUserId: async () => 'u1' }))
vi.mock('@/api/exercises', () => ({
  fetchExercises: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
}))
vi.mock('@/api/recommendations', () => ({ fetchRecommendation: vi.fn<() => Promise<unknown>>() }))
vi.mock('@/api/workouts', () => ({ createWorkout: vi.fn<() => Promise<unknown>>() }))

const draft = {
  note: '',
  sets: [
    {
      exerciseId: 1,
      exerciseName: 'Bankdrücken',
      weightKg: 60,
      reps: 8,
      warmup: false,
      recommended: true,
    },
  ],
}

async function open() {
  usePlanStartStore().put(structuredClone(draft))
  const wrapper = mount(LiveView)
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

describe('LiveView', () => {
  beforeEach(() => {
    localStorage.clear()
    push.mockReset()
    vi.mocked(createWorkout)
      .mockReset()
      .mockResolvedValue({ id: 1, date: '2026-12-17', note: null, sets: [] })
  })

  it('lehnt Beenden ohne abgeschlossenen Satz ab', async () => {
    const wrapper = await open()
    await click(wrapper, 'Training beenden')

    expect(createWorkout).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('mindestens einen Satz')
  })

  it('erfasst einen Satz, startet die Pause und speichert das Training', async () => {
    const wrapper = await open()
    expect(wrapper.text()).toContain('Bankdrücken')

    await click(wrapper, 'Satz abschließen')
    expect(wrapper.find('[role="timer"]').text()).toBe('1:30')
    await click(wrapper, 'Training beenden')

    expect(vi.mocked(createWorkout).mock.calls[0]![0].sets).toEqual([
      { exerciseId: 1, weightKg: 60, reps: 8 },
    ])
    expect(localStorage.getItem('fitness-live:v1:u1')).toBeNull()
    expect(push).toHaveBeenCalledWith('/')
  })

  it('behält alles, wenn das Speichern fehlschlägt', async () => {
    vi.mocked(createWorkout).mockRejectedValue(new Error('offline'))
    const wrapper = await open()
    await click(wrapper, 'Satz abschließen')
    await click(wrapper, 'Training beenden')

    expect(wrapper.text()).toContain('offline')
    expect(localStorage.getItem('fitness-live:v1:u1')).not.toBeNull()
    expect(push).not.toHaveBeenCalled()
  })

  it('meldet, wenn die Übungen nicht geladen werden', async () => {
    vi.mocked(fetchExercises).mockRejectedValueOnce(new Error('offline'))
    const wrapper = await open()

    expect(wrapper.text()).toContain('Übungen nicht geladen: offline')
    expect(wrapper.find('#live-exercise').exists()).toBe(false)
  })
})
