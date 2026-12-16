// Gemeinsame Vorbereitung für alle Tests: Vuetify, Pinia und was jsdom nicht kennt.
import { beforeEach } from 'vitest'
import { config, enableAutoUnmount } from '@vue/test-utils'
import { afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import vuetify from '@/plugins/vuetify'

Object.assign(globalThis, {
  ResizeObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
  visualViewport: new EventTarget(),
})

enableAutoUnmount(afterEach)

// Neuere Node-Versionen bringen ein unbrauchbares localStorage mit; hier ein Ersatz im Speicher.
const stored = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
    clear: () => stored.clear(),
  },
})

beforeEach(() => {
  stored.clear()
  const pinia = createPinia()
  setActivePinia(pinia)
  config.global.plugins = [vuetify, pinia]
})

afterEach(() => {
  // Dialoge und Menüs hängen direkt am body
  document.body.innerHTML = ''
})
