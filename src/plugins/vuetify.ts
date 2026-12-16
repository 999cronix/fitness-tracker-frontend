// Einrichtung von Vuetify. Komponenten werden beim Bauen automatisch eingebunden (vite-plugin-vuetify).
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { dark, light } from '@/theme/palette'

export default createVuetify({
  theme: {
    defaultTheme: 'dark',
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
