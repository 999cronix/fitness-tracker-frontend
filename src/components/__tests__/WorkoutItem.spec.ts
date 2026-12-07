import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WorkoutItem from '../WorkoutItem.vue'

describe('WorkoutItem', () => {
  it('meldet beim Klick auf Löschen die id des Eintrags', async () => {
    const wrapper = mount(WorkoutItem, {
      props: { entry: { id: 7, date: '2026-10-05', exercise: 'Squat', weightKg: 80, reps: 5 } },
    })

    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('delete')).toEqual([[7]])
  })
})
