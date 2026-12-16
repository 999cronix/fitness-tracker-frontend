// Test für WorkoutItem: Anzeige einer Einheit mit ihren Sätzen und die beiden Buttons.
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WorkoutItem from '../WorkoutItem.vue'
import { workout } from '@/test/fixtures'

describe('WorkoutItem', () => {
  it('zeigt Datum, Notiz und alle Sätze', () => {
    const w = workout(3, '2026-10-05', {
      note: 'Push-Tag',
      sets: [
        { id: 1, setNumber: 1, exerciseId: 1, exerciseName: 'Bankdrücken', weightKg: 60, reps: 8 },
        {
          id: 2,
          setNumber: 2,
          exerciseId: 1,
          exerciseName: 'Bankdrücken',
          weightKg: 62.5,
          reps: 6,
        },
      ],
    })
    const wrapper = mount(WorkoutItem, { props: { workout: w } })

    expect(wrapper.text()).toContain('05.10.2026')
    expect(wrapper.text()).toContain('Push-Tag')
    // Beide Sätze stehen unter einer Übung; darunter das Volumen (60 × 8 + 62,5 × 6)
    expect(wrapper.findAll('.sets li')).toHaveLength(1)
    expect(wrapper.text()).toContain('60 kg × 8')
    expect(wrapper.text()).toContain('62,5 kg × 6')
    expect(wrapper.text()).toContain('Volumen 855 kg')
  })

  it('kennzeichnet Aufwärmsätze und zählt sie nicht zum Volumen', () => {
    const base = { exerciseId: 1, exerciseName: 'Bankdrücken' }
    const w = workout(3, '2026-10-05', {
      sets: [
        { ...base, id: 1, setNumber: 1, weightKg: 20, reps: 10, warmup: true },
        { ...base, id: 2, setNumber: 2, weightKg: 60, reps: 8 },
      ],
    })
    const wrapper = mount(WorkoutItem, { props: { workout: w } })

    expect(wrapper.text()).toContain('20 kg × 10 (Aufwärmen)')
    expect(wrapper.text()).not.toContain('60 kg × 8 (Aufwärmen)')
    expect(wrapper.text()).toContain('Volumen 480 kg')
  })

  it('meldet Bearbeiten und Löschen mit der id der Einheit', async () => {
    const wrapper = mount(WorkoutItem, { props: { workout: workout(3, '2026-10-05') } })

    const [edit, remove] = wrapper.findAll('button')
    await edit!.trigger('click')
    await remove!.trigger('click')

    expect(wrapper.emitted('edit')).toEqual([[3]])
    expect(wrapper.emitted('delete')).toEqual([[3]])
  })
})
