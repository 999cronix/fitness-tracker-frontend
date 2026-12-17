import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import ProgressView from '../ProgressView.vue'
import { fetchE1rm, fetchFrequency, fetchSummary, fetchVolume } from '@/api/stats'
import { fetchExercises } from '@/api/exercises'

vi.mock('@/api/stats', () => ({
  fetchVolume: vi.fn<() => Promise<unknown>>(),
  fetchFrequency: vi.fn<() => Promise<unknown>>(),
  fetchE1rm: vi.fn<() => Promise<unknown>>(),
  fetchSummary: vi.fn<() => Promise<unknown>>(),
}))
vi.mock('@/api/exercises', () => ({ fetchExercises: vi.fn<() => Promise<unknown>>() }))
vi.mock('@/api/recommendations', () => ({
  fetchRecommendation: async () => ({
    action: 'HOLD',
    weightKg: 60,
    targetReps: 12,
    repsMin: 8,
    repsMax: 12,
    reason: 'Bestätige das Gewicht.',
    basedOnDate: '2026-12-14',
  }),
}))
vi.mock('vue-chartjs', () => ({
  Bar: { props: ['data'], template: '<canvas data-test="bar" />' },
  Line: { props: ['data'], template: '<canvas data-test="line" />' },
}))

const volume = vi.mocked(fetchVolume)
const frequency = vi.mocked(fetchFrequency)
const e1rm = vi.mocked(fetchE1rm)
const summary = vi.mocked(fetchSummary)

async function open() {
  const wrapper = mount(ProgressView, { global: { stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return wrapper
}

const tile = (wrapper: Awaited<ReturnType<typeof open>>, label: string) =>
  wrapper.findAll('button.tile').find((b) => b.text().includes(label))!

describe('ProgressView', () => {
  beforeEach(() => {
    vi.mocked(fetchExercises).mockResolvedValue([
      { id: 1, name: 'Bankdrücken', category: 'CHEST', custom: false },
    ])
    for (const mock of [volume, frequency, e1rm, summary]) mock.mockReset()
    volume.mockResolvedValue([{ weekStart: '2026-12-14', volumeKg: 1200 }])
    frequency.mockResolvedValue([{ weekStart: '2026-12-14', workouts: 2 }])
    e1rm.mockResolvedValue([{ date: '2026-12-14', e1rmKg: 84, weightKg: 70, reps: 6 }])
    summary.mockResolvedValue({
      workoutsThisWeek: 2,
      weeklyGoal: 3,
      volumeThisWeekKg: 1200,
      volumeAvg4WeeksKg: 1000,
      setsThisWeek: 6,
      bestE1rmKg: null,
    })
  })

  it('zeigt Kennzahlen und das Volumen der letzten zwölf Wochen', async () => {
    const wrapper = await open()

    expect(volume).toHaveBeenCalledWith(12, undefined)
    expect(wrapper.text()).toContain('2 von 3')
    expect(wrapper.text()).toContain('1.200 kg')
    expect(wrapper.text()).toContain('▲ 20 %')
    expect(wrapper.text()).toContain('Volumen pro Woche')
    expect(wrapper.text()).toContain('14.12.')
  })

  it('wechselt das Diagramm beim Antippen einer Kachel', async () => {
    const wrapper = await open()
    await tile(wrapper, 'Trainings').trigger('click')

    expect(wrapper.text()).toContain('Trainings pro Woche')
    expect(wrapper.text()).not.toContain('Volumen pro Woche')
    expect(tile(wrapper, 'Trainings').attributes('aria-pressed')).toBe('true')
  })

  it('lädt bei anderem Zeitraum neu', async () => {
    const wrapper = await open()
    await wrapper.get('#progress-range').setValue('4')
    await flushPromises()

    expect(volume).toHaveBeenLastCalledWith(4, undefined)
  })

  it('zeigt bei gewählter Übung Maximum, Verlauf, Tabelle und Empfehlung', async () => {
    summary.mockResolvedValue({
      workoutsThisWeek: 1,
      weeklyGoal: 3,
      volumeThisWeekKg: 420,
      volumeAvg4WeeksKg: 0,
      setsThisWeek: 1,
      bestE1rmKg: 84,
    })
    const wrapper = await open()
    await wrapper.get('#progress-exercise').setValue('1')
    await flushPromises()

    expect(e1rm).toHaveBeenLastCalledWith(1, 12)
    expect(summary).toHaveBeenLastCalledWith(1)
    expect(volume).toHaveBeenLastCalledWith(12, 1)
    await tile(wrapper, '1RM').trigger('click')
    expect(wrapper.find('[data-test="line"]').exists()).toBe(true)
    const row = wrapper.get('.history tbody tr').text()
    expect(row).toContain('14.12.2026')
    expect(row).toContain('70 kg')
    expect(row).toContain('84 kg')
    expect(wrapper.text()).toContain('Bestätige das Gewicht.')
    // Auf dieser Seite gibt es nichts zu übernehmen
    expect(wrapper.text()).not.toContain('Übernehmen')
  })

  it('zeigt ohne Trainings einen Hinweis mit Link statt leerer Diagramme', async () => {
    frequency.mockResolvedValue([])
    const wrapper = await open()

    expect(wrapper.text()).toContain('Erstes Training anlegen')
    expect(wrapper.findComponent(RouterLinkStub).props('to')).toBe('/')
    expect(wrapper.find('[data-test="bar"]').exists()).toBe(false)
  })

  it('bietet nach einem Fehler einen neuen Versuch an', async () => {
    summary.mockRejectedValueOnce(new Error('Der Server ist gerade nicht erreichbar.'))
    const wrapper = await open()
    expect(wrapper.text()).toContain('nicht erreichbar')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Erneut versuchen')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('2 von 3')
  })
})
