import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import RingGauge from '../RingGauge.vue'
import ArcGauge from '../ArcGauge.vue'
import StatCard from '../StatCard.vue'
import ChartCard from '../ChartCard.vue'

// Im Test gibt es kein Canvas, deshalb ein Platzhalter für die Diagramme.
vi.mock('vue-chartjs', () => ({
  Bar: { name: 'Bar', props: ['data', 'options'], template: '<canvas data-test="bar" />' },
  Line: { name: 'Line', props: ['data', 'options'], template: '<canvas data-test="line" />' },
}))

// Anteil des gefüllten Bogens: pathLength ist 100
const filled = (wrapper: ReturnType<typeof mount>) =>
  Number(wrapper.get('.fill').attributes('stroke-dasharray')!.split(' ')[0])

describe('RingGauge', () => {
  it('zeigt Wert und Ziel und füllt anteilig', () => {
    const wrapper = mount(RingGauge, { props: { value: 2, max: 4, label: 'Trainings' } })
    expect(wrapper.text()).toContain('2 von 4')
    expect(wrapper.text()).toContain('Trainings')
    expect(filled(wrapper)).toBe(50)
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Trainings: 2 von 4')
  })

  it('läuft bei übertroffenem Ziel nicht über', () => {
    const wrapper = mount(RingGauge, { props: { value: 6, max: 3, label: 'Trainings' } })
    expect(filled(wrapper)).toBe(100)
  })
})

describe('ArcGauge', () => {
  it('rechnet gegen den Schnitt, die Skala endet bei 150 %', () => {
    const wrapper = mount(ArcGauge, { props: { value: 900, average: 1200, label: 'Volumen' } })
    expect(wrapper.text()).toContain('900 kg')
    expect(wrapper.text()).toContain('75 % deines 4-Wochen-Schnitts')
    expect(filled(wrapper)).toBe(50)
  })

  it('ohne Schnitt gibt es keinen Vergleich', () => {
    const wrapper = mount(ArcGauge, { props: { value: 500, average: 0, label: 'Volumen' } })
    expect(wrapper.text()).toContain('Noch kein Vergleich')
    expect(filled(wrapper)).toBe(0)
  })
})

describe('StatCard', () => {
  it('zeigt den Unterschied zum Schnitt mit Richtung', () => {
    const up = mount(StatCard, { props: { label: 'Volumen', value: '1.040 kg', change: 4 } })
    const down = mount(StatCard, { props: { label: 'Volumen', value: '900 kg', change: -10 } })
    expect(up.text()).toContain('▲ 4 %')
    expect(down.text()).toContain('▼ 10 %')
  })

  it('kommt ohne Vergleich aus', () => {
    const wrapper = mount(StatCard, { props: { label: 'Sätze', value: '12' } })
    expect(wrapper.text()).not.toMatch(/[▲▼]/)
  })
})

describe('ChartCard', () => {
  const props = {
    title: 'Volumen pro Woche',
    type: 'bar' as const,
    color: 'data-strain' as const,
    unit: 'kg',
    labels: ['07.12.', '14.12.'],
    values: [0, 1200],
  }

  it('zeichnet das Diagramm und bietet die Werte als Tabelle an', () => {
    const wrapper = mount(ChartCard, { props })
    expect(wrapper.find('[data-test="bar"]').exists()).toBe(true)
    const rows = wrapper.findAll('tbody tr').map((r) => r.text())
    expect(rows).toEqual(['07.12.0 kg', '14.12.1.200 kg'])
  })

  it('zeigt ohne Werte einen Hinweis statt eines leeren Diagramms', () => {
    const wrapper = mount(ChartCard, { props: { ...props, values: [0, 0] } })
    expect(wrapper.find('[data-test="bar"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Noch keine Daten')
  })

  it('kann auch eine Linie zeichnen', () => {
    const wrapper = mount(ChartCard, { props: { ...props, type: 'line' as const } })
    expect(wrapper.find('[data-test="line"]').exists()).toBe(true)
  })
})
