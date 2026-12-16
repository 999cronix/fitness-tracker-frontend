// Test für LoginView: Der Button startet die Anmeldung und übergibt die gewünschte Seite.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import LoginView from '../LoginView.vue'

const signIn = vi.fn<(path: string) => Promise<void>>()
vi.mock('@/auth/okta', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/auth/okta')>()),
  signIn: (path: string) => signIn(path),
}))
const route = { query: {} as Record<string, unknown> }
vi.mock('vue-router', () => ({ useRoute: () => route }))

describe('LoginView', () => {
  beforeEach(() => {
    signIn.mockReset()
    route.query = {}
  })

  it('leitet zu Okta und merkt sich die gewünschte Seite', async () => {
    route.query = { redirect: '/?tab=1' }
    const wrapper = mount(LoginView)
    await wrapper.get('button').trigger('click')
    expect(signIn).toHaveBeenCalledWith('/?tab=1')
  })

  it('weist auf die Registrierung hin', () => {
    expect(mount(LoginView).text()).toContain('Neu hier? Registriere dich auf der nächsten Seite.')
  })

  it('nimmt keine fremden Adressen als Ziel', async () => {
    route.query = { redirect: 'https://boese.example' }
    const wrapper = mount(LoginView)
    await wrapper.get('button').trigger('click')
    expect(signIn).toHaveBeenCalledWith('/')
  })

  it('zeigt einen Fehler, wenn Okta nicht eingerichtet ist', async () => {
    signIn.mockRejectedValue(new Error('Okta ist nicht eingerichtet'))
    const wrapper = mount(LoginView)
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Okta ist nicht eingerichtet')
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()
  })
})
