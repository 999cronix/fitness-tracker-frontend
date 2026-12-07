// Test für WorkoutList: rendert jede Einheit und reicht die Ereignisse nach oben weiter.
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WorkoutList from '../WorkoutList.vue'
import WorkoutItem from '../WorkoutItem.vue'
import { workout } from '@/test/fixtures'

describe('WorkoutList', () => {
  it('zeigt für jede Einheit ein WorkoutItem', () => {
    const wrapper = mount(WorkoutList, {
      props: { workouts: [workout(1, '2026-10-05'), workout(2, '2026-10-06')] },
    })
    expect(wrapper.findAllComponents(WorkoutItem)).toHaveLength(2)
  })

  it('reicht edit und delete weiter', async () => {
    const wrapper = mount(WorkoutList, { props: { workouts: [workout(7, '2026-10-05')] } })
    const item = wrapper.getComponent(WorkoutItem)
    item.vm.$emit('edit', 7)
    item.vm.$emit('delete', 7)
    expect(wrapper.emitted('edit')).toEqual([[7]])
    expect(wrapper.emitted('delete')).toEqual([[7]])
  })
})
