import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      // Die Tests laufen ohne Okta, auch wenn lokal eine .env.local mit echten Werten liegt.
      env: { VITE_OKTA_ISSUER: '', VITE_OKTA_CLIENT_ID: '' },
      coverage: {
        include: ['src/**/*.{ts,vue}'],
        // Die Musterseite gibt es nur in der Entwicklung, main.ts startet nur die App.
        exclude: ['src/**/__tests__/**', 'src/test/**', 'src/main.ts', 'src/views/DesignView.vue'],
      },
      setupFiles: ['./src/test/setup.ts'],
      // Vuetify lädt CSS-Dateien; deshalb muss Vite das Paket in Tests mitverarbeiten.
      server: { deps: { inline: ['vuetify'] } },
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
