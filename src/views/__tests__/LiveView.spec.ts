import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import LiveView from '../LiveView.vue'
import { fetchExercises } from '@/api/exercises'
import { fetchRecommendation } from '@/api/recommendations'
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

  it('fügt eine Übung mit der Empfehlung als Startwert hinzu und entfernt sie wieder', async () => {
    vi.mocked(fetchExercises).mockResolvedValueOnce([
      { id: 2, name: 'Rudern', category: 'BACK', custom: false },
    ])
    vi.mocked(fetchRecommendation).mockResolvedValueOnce({ weightKg: 42.5, targetReps: 9 } as never)
    const wrapper = await open()

    await wrapper.get('#live-exercise').setValue(2)
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe('Rudern')
    expect((wrapper.get('#live-weight').element as HTMLInputElement).value).toBe('42,5')
    expect((wrapper.get('#live-reps').element as HTMLInputElement).value).toBe('9')

    await click(wrapper, 'Satz entfernen')
    expect(wrapper.get('h1').text()).toBe('Bankdrücken')
  })

  it('ändert Werte mit den Knöpfen und verlangt gültige Zahlen', async () => {
    const wrapper = await open()
    await wrapper.get('[aria-label="Gewicht in kg erhöhen"]').trigger('click')
    expect((wrapper.get('#live-weight').element as HTMLInputElement).value).toBe('62,5')

    await wrapper.get('#live-reps').setValue('')
    await click(wrapper, 'Satz abschließen')

    expect(wrapper.text()).toContain('Bitte Gewicht')
  })

  it('verwirft das Training nach Rückfrage', async () => {
    const wrapper = await open()
    await click(wrapper, 'Abbrechen')
    document.body.querySelector<HTMLElement>('[data-test="bestaetigen"]')!.click()
    await flushPromises()

    expect(localStorage.getItem('fitness-live:v1:u1')).toBeNull()
    expect(push).toHaveBeenCalledWith('/')
    document.body.innerHTML = ''
  })
})
