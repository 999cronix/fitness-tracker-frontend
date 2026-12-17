import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import LoginCallbackView from '../LoginCallbackView.vue'
import { handleLoginCallback } from '@/auth/okta'

vi.mock('@/auth/okta', () => ({ handleLoginCallback: vi.fn<() => Promise<void>>() }))

const open = async () => {
  const wrapper = mount(LoginCallbackView, { global: { stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return wrapper
}

describe('LoginCallbackView', () => {
  it('schließt die Anmeldung ab', async () => {
    vi.mocked(handleLoginCallback).mockResolvedValue()
    const wrapper = await open()

    expect(handleLoginCallback).toHaveBeenCalled()
    expect(wrapper.text()).toContain('Anmeldung wird abgeschlossen')
  })

  it('zeigt bei einem Fehler den Weg zurück zur Anmeldung', async () => {
    vi.mocked(handleLoginCallback).mockRejectedValue(new Error('abgelaufen'))
    const wrapper = await open()

    expect(wrapper.get('[role="alert"]').text()).toContain('abgelaufen')
    expect(wrapper.getComponent(RouterLinkStub).props('to')).toBe('/login')
  })
})
