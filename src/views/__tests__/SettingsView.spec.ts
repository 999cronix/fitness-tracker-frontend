import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SettingsView from '../SettingsView.vue'
import { deleteMyData, fetchSettings, saveSettings } from '@/api/settings'

vi.mock('@/api/settings', () => ({
  fetchSettings: vi.fn<() => Promise<unknown>>(),
  saveSettings: vi.fn<() => Promise<unknown>>(),
  deleteMyData: vi.fn<() => Promise<unknown>>(),
}))
vi.mock('@/auth/okta', () => ({
  getUserId: async () => 'u1',
  getUserName: async () => 'Alex Beispiel',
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

  it('zeigt einen Fehler mit neuem Versuch, wenn das Ziel nicht geladen werden kann', async () => {
    load.mockRejectedValueOnce(new Error('offline'))
    const wrapper = await open()
    expect(wrapper.find('#weekly-goal').exists()).toBe(false)
    expect(wrapper.text()).toContain('Wochenziel nicht geladen: offline')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Erneut versuchen')!
      .trigger('click')
    await flushPromises()

    expect(wrapper.find('#weekly-goal').exists()).toBe(true)
  })

  const inBody = (selector: string) => document.body.querySelector<HTMLElement>(selector)!

  async function openDialog(word: string) {
    const wrapper = await open()
    await wrapper.get('[data-test="daten-loeschen"]').trigger('click')
    await flushPromises()
    const field = inBody('#delete-word') as HTMLInputElement
    field.value = word
    field.dispatchEvent(new Event('input'))
    await flushPromises()
    inBody('[data-test="bestaetigen"]').click()
    await flushPromises()
    return wrapper
  }

  it('zeigt den Namen', async () => {
    const wrapper = await open()
    expect(wrapper.text()).toContain('Alex Beispiel')
  })

  it('löscht ohne das Wort LÖSCHEN nichts', async () => {
    vi.mocked(deleteMyData).mockReset()
    await openDialog('löschen')

    expect(deleteMyData).not.toHaveBeenCalled()
    document.body.innerHTML = ''
  })

  it('löscht mit dem Wort alles, auch Entwurf und Live-Training im Browser', async () => {
    vi.mocked(deleteMyData).mockReset().mockResolvedValue(undefined)
    localStorage.setItem('fitness-draft:u1', '{}')
    localStorage.setItem('fitness-live:v1:u1', '{}')
    await openDialog('LÖSCHEN')

    expect(deleteMyData).toHaveBeenCalledOnce()
    expect(localStorage.getItem('fitness-draft:u1')).toBeNull()
    expect(localStorage.getItem('fitness-live:v1:u1')).toBeNull()
    document.body.innerHTML = ''
  })
})
