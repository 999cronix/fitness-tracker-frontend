// Einrichtung von Vuetify. Komponenten werden beim Bauen automatisch eingebunden (vite-plugin-vuetify).
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import { readThemeChoice } from '@/composables/themeChoice'
import { dark, light } from '@/theme/palette'

export default createVuetify({
  // Symbole als SVG, ohne Symbolschrift
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  theme: {
    defaultTheme: readThemeChoice(),
    themes: {
      dark: { dark: true, colors: dark },
      light: { dark: false, colors: light },
    },
  },
  defaults: {
    VBtn: { rounded: 'lg' },
    VCard: { rounded: 'lg', flat: true },
    VTextField: { variant: 'outlined', rounded: 'lg' },
  },
})
