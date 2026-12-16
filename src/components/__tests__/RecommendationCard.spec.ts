import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import RecommendationCard from '../RecommendationCard.vue'
import { fetchRecommendation } from '@/api/recommendations'
import type { Recommendation } from '@/types/workout'

vi.mock('@/api/recommendations', () => ({ fetchRecommendation: vi.fn<() => Promise<unknown>>() }))

const increase: Recommendation = {
  action: 'INCREASE_WEIGHT',
  weightKg: 62.5,
  targetReps: 8,
  repsMin: 8,
  repsMax: 12,
  reason: 'Alle Sätze an der Obergrenze. Daher plus 2,5 %.',
  basedOnDate: '2026-12-14',
}

const load = vi.mocked(fetchRecommendation)

async function show(result: Recommendation) {
  load.mockResolvedValue(result)
  const wrapper = mount(RecommendationCard, { props: { exerciseId: 1 } })
  await flushPromises()
  return wrapper
}

describe('RecommendationCard', () => {
  // Mit Klammern: Ein zurückgegebener Mock würde sonst als Aufräumfunktion aufgerufen.
  beforeEach(() => {
    load.mockReset()
  })

  it('zeigt Gewicht, Wiederholungen, Grund und Datum', async () => {
    const wrapper = await show(increase)
    expect(load).toHaveBeenCalledWith(1)
    expect(wrapper.text()).toContain('62,5 kg × 8')
    expect(wrapper.text()).toContain('Gewicht erhöhen')
    expect(wrapper.text()).toContain(increase.reason)
    expect(wrapper.text()).toContain('14.12.2026')
  })

  it('meldet bei Übernehmen Gewicht und Wiederholungen', async () => {
    const wrapper = await show(increase)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('apply')).toEqual([[{ weightKg: 62.5, reps: 8 }]])
  })

  it('zeigt ohne Verlauf nur den Hinweis', async () => {
    const wrapper = await show({
      ...increase,
      action: 'NO_DATA',
      weightKg: null,
      targetReps: null,
      reason: 'Noch keine Arbeitssätze gespeichert.',
      basedOnDate: null,
    })
    expect(wrapper.text()).toContain('Noch keine Arbeitssätze')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('bleibt bei einem Fehler unsichtbar', async () => {
    load.mockRejectedValue(new Error('404'))
    const wrapper = mount(RecommendationCard, { props: { exerciseId: 1 } })
    await flushPromises()
    expect(wrapper.text()).toBe('')
  })

  it('lädt neu, wenn die Übung wechselt, und verwirft die alte Antwort', async () => {
    let finishOld: (r: Recommendation) => void = () => {}
    load.mockImplementationOnce(() => new Promise((resolve) => (finishOld = resolve)))
    load.mockResolvedValue({ ...increase, weightKg: 100 })
    const wrapper = mount(RecommendationCard, { props: { exerciseId: 1 } })
    await wrapper.setProps({ exerciseId: 2 })
    await flushPromises()
    finishOld(increase)
    await flushPromises()
    expect(wrapper.text()).toContain('100 kg')
  })
})
