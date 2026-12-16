// Reihenfolge wichtig: zuerst die CSS-Schichten festlegen, dann Schrift, Vuetify und eigene Stile.
import './styles/layers.css'
import '@fontsource-variable/inter'
import vuetify from './plugins/vuetify'
import './styles/tokens.css'
import './styles/base.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)
app.use(vuetify)

app.mount('#app')
