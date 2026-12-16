// Reihenfolge wichtig: zuerst die CSS-Schichten festlegen, dann Schrift, Vuetify und eigene Stile.
import './styles/layers.css'
import '@fontsource-variable/inter'
import vuetify from './plugins/vuetify'
import './styles/tokens.css'
import './styles/base.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { onUnauthorized, wakeServer } from './api/http'
import { useUiStore } from './stores/ui'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(vuetify)

// Token abgelaufen oder ungültig: Meldung zeigen und zur Anmeldung, danach zurück zur Seite
onUnauthorized(() => {
  useUiStore().notify('Du bist nicht mehr angemeldet.')
  void router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
})

app.mount('#app')

void wakeServer()
