// Test für den Rahmen der App: Navigation, Seitentitel und Konto-Menü.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, config } from '@vue/test-utils'
import App from '@/App.vue'
import router from '@/router'

const signOut = vi.fn<() => Promise<void>>()
const authenticated = vi.fn<() => Promise<boolean>>()
vi.mock('@/auth/okta', () => ({
  CALLBACK_PATH: '/login/callback',
  isAuthenticated: () => authenticated(),
  getUserName: async () => 'Alice',
  signOut: () => signOut(),
  signIn: vi.fn<() => Promise<void>>(),
  safeRedirectPath: () => '/',
}))

async function open(path: string) {
  await router.push(path)
  const wrapper = mount(App, {
    attachTo: document.body,
    global: { plugins: [router, ...config.global.plugins] },
  })
  await flushPromises()
  return wrapper
}

describe('AppShell', () => {
  beforeEach(() => {
    authenticated.mockResolvedValue(true)
  })

  it('zeigt die vier Bereiche und den Titel der Seite', async () => {
    const wrapper = await open('/plans')

    const links = wrapper.findAll('nav a').map((a) => a.attributes('href'))
    expect(links).toEqual(['/', '/plans', '/progress', '/exercises'])
    expect(wrapper.get('h1').text()).toBe('Pläne')
  })

  it('meldet über das Konto-Menü ab und zeigt den Namen', async () => {
    const wrapper = await open('/exercises')

    await wrapper.get('[aria-label="Konto"]').trigger('click')
    await flushPromises()
    expect(document.body.textContent).toContain('Angemeldet als Alice')

    const logout = document.body.querySelector<HTMLElement>('[data-test="abmelden"]')!
    logout.click()
    expect(signOut).toHaveBeenCalledOnce()
  })

  it('zeigt auf der Anmeldeseite keine Navigation', async () => {
    authenticated.mockResolvedValue(false)
    const wrapper = await open('/login')

    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Konto"]').exists()).toBe(false)
  })
})
