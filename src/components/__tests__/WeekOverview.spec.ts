import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import WeekOverview from '../WeekOverview.vue'
import { fetchSummary } from '@/api/stats'

vi.mock('@/api/stats', () => ({ fetchSummary: vi.fn<() => Promise<unknown>>() }))

const load = vi.mocked(fetchSummary)
const summary = {
  workoutsThisWeek: 2,
  weeklyGoal: 3,
  volumeThisWeekKg: 8200,
  volumeAvg4WeeksKg: 8000,
  setsThisWeek: 24,
  bestE1rmKg: 87.5,
}

async function open() {
  const wrapper = mount(WeekOverview, { props: { version: 1 } })
  await flushPromises()
  return wrapper
}

describe('WeekOverview', () => {
  beforeEach(() => {
    load.mockReset()
    load.mockResolvedValue(summary)
  })

  it('zeigt Ring, Bogen und vier Kennzahlen', async () => {
    const wrapper = await open()

    expect(wrapper.text()).toContain('2 von 3')
    expect(wrapper.text()).toContain('102 % deines 4-Wochen-Schnitts')
    for (const value of ['Trainings', '8.200 kg', '24', '87,5 kg']) {
      expect(wrapper.text()).toContain(value)
    }
  })

  it('lädt neu, wenn sich die Trainings ändern', async () => {
    const wrapper = await open()
    load.mockResolvedValue({ ...summary, workoutsThisWeek: 3 })

    await wrapper.setProps({ version: 2 })
    await flushPromises()

    expect(wrapper.text()).toContain('3 von 3')
  })

  it('zeigt ohne Sätze in der Woche einen Strich beim Maximum', async () => {
    load.mockResolvedValue({ ...summary, workoutsThisWeek: 0, bestE1rmKg: null })
    const wrapper = await open()

    expect(wrapper.text()).toContain('–')
    expect(wrapper.text()).toContain('Diese Woche noch kein Training')
  })

  it('bleibt bei einem Fehler unsichtbar', async () => {
    load.mockRejectedValue(new Error('404'))
    const wrapper = await open()

    expect(wrapper.text()).toBe('')
  })
})
