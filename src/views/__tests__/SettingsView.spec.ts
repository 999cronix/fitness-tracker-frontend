import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SettingsView from '../SettingsView.vue'
import { fetchSettings, saveSettings } from '@/api/settings'

vi.mock('@/api/settings', () => ({
  fetchSettings: vi.fn<() => Promise<unknown>>(),
  saveSettings: vi.fn<() => Promise<unknown>>(),
}))

const load = vi.mocked(fetchSettings)
const save = vi.mocked(saveSettings)

async function open() {
  const wrapper = mount(SettingsView)
  await flushPromises()
  return wrapper
}

describe('SettingsView', () => {
  beforeEach(() => {
    load.mockReset()
    save.mockReset()
    load.mockResolvedValue({ weeklyGoal: 4 })
  })

  it('zeigt das gespeicherte Wochenziel und speichert eine Änderung', async () => {
    save.mockResolvedValue({ weeklyGoal: 5 })
    const wrapper = await open()
    const select = wrapper.get<HTMLSelectElement>('#weekly-goal')
    expect(select.element.value).toBe('4')

    await select.setValue('5')
    await flushPromises()

    expect(save).toHaveBeenCalledWith(5)
    expect(select.element.value).toBe('5')
  })

  it('stellt nach einem Fehler den alten Wert wieder her', async () => {
    save.mockRejectedValue(new Error('Der Server ist gerade nicht erreichbar.'))
    const wrapper = await open()
    const select = wrapper.get<HTMLSelectElement>('#weekly-goal')

    await select.setValue('7')
    await flushPromises()

    expect(select.element.value).toBe('4')
    expect(wrapper.get('[role="alert"]').text()).toContain('nicht erreichbar')
  })

  it('blendet die Zeile aus, wenn das Ziel nicht geladen werden kann', async () => {
    load.mockRejectedValue(new Error('404'))
    const wrapper = await open()
    expect(wrapper.find('#weekly-goal').exists()).toBe(false)
  })
})
