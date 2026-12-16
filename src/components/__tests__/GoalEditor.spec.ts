import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import GoalEditor from '../GoalEditor.vue'
import { deleteGoal, saveGoal } from '@/api/exercises'

vi.mock('@/api/exercises', () => ({
  saveGoal: vi.fn<() => Promise<unknown>>(),
  deleteGoal: vi.fn<() => Promise<unknown>>(),
}))

const save = vi.mocked(saveGoal)
const reset = vi.mocked(deleteGoal)

const exercise = {
  id: 1,
  name: 'Bankdrücken',
  category: 'CHEST' as const,
  custom: false,
  repsMin: 8,
  repsMax: 12,
  goalCustom: false,
}

const button = (wrapper: VueWrapper, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text)!

async function open(overrides = {}) {
  const wrapper = mount(GoalEditor, { props: { exercise: { ...exercise, ...overrides } } })
  await button(wrapper, 'Ändern').trigger('click')
  return wrapper
}

const values = (wrapper: VueWrapper) =>
  wrapper.findAll('input').map((i) => (i.element as HTMLInputElement).value)

describe('GoalEditor', () => {
  beforeEach(() => {
    save.mockReset()
    reset.mockReset()
  })

  it('zeigt den Bereich und öffnet leere Felder', async () => {
    const wrapper = mount(GoalEditor, { props: { exercise } })
    expect(wrapper.text()).toContain('8 bis 12 Wiederholungen')

    await button(wrapper, 'Ändern').trigger('click')
    expect(values(wrapper)).toEqual(['', ''])
  })

  it('füllt eine Voreinstellung ein und speichert sie', async () => {
    save.mockResolvedValue({ repsMin: 1, repsMax: 6, custom: true })
    const wrapper = await open()

    await button(wrapper, 'Kraft 1 bis 6').trigger('click')
    expect(values(wrapper)).toEqual(['1', '6'])
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(save).toHaveBeenCalledWith(1, 1, 6)
    expect(wrapper.emitted('changed')).toEqual([[{ repsMin: 1, repsMax: 6, goalCustom: true }]])
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it.each([
    ['', '10'],
    ['0', '10'],
    ['10', '10'],
    ['8', '31'],
    ['8,5', '12'],
  ])('lehnt %s bis %s mit einem Hinweis ab', async (min, max) => {
    const wrapper = await open()
    const [low, high] = wrapper.findAll('input')
    await low!.setValue(min)
    await high!.setValue(max)
    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[role="alert"]').text()).toContain('1 bis 30')
    expect(save).not.toHaveBeenCalled()
  })

  it('setzt einen eigenen Bereich auf den Standard zurück', async () => {
    reset.mockResolvedValue(undefined)
    const wrapper = await open({ repsMin: 1, repsMax: 6, goalCustom: true })

    await button(wrapper, 'Zurücksetzen').trigger('click')
    await flushPromises()

    expect(reset).toHaveBeenCalledWith(1)
    expect(wrapper.emitted('changed')).toEqual([[{ repsMin: 8, repsMax: 12, goalCustom: false }]])
  })

  it('bietet ohne eigenen Bereich kein Zurücksetzen an', async () => {
    const wrapper = await open()
    expect(button(wrapper, 'Zurücksetzen')).toBeUndefined()
  })

  it('zeigt einen Fehler beim Speichern und bleibt offen', async () => {
    save.mockRejectedValue(new Error('Der Server ist gerade nicht erreichbar.'))
    const wrapper = await open()
    await button(wrapper, 'Standard 8 bis 12').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('nicht erreichbar')
    expect(wrapper.find('form').exists()).toBe(true)
  })
})
