<script setup lang="ts">
// Anmeldeseite. Der Button leitet zu Okta weiter; danach geht es zur ursprünglich gewünschten Seite.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { safeRedirectPath, signIn } from '@/auth/okta'

const route = useRoute()
const error = ref<string | null>(null)
// true, solange die Weiterleitung startet. Verhindert doppelte Klicks.
const redirecting = ref(false)

async function login() {
  error.value = null
  redirecting.value = true
  try {
    await signIn(safeRedirectPath(route.query.redirect))
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
    redirecting.value = false
  }
}
</script>

<template>
  <h1>Fitness-Tracker</h1>
  <p>Melde dich an, um deine Trainings zu sehen und neue einzutragen.</p>
  <button type="button" :disabled="redirecting" @click="login">
    {{ redirecting ? 'Weiterleitung...' : 'Mit Okta anmelden' }}
  </button>
  <p v-if="error" role="alert">Anmeldung nicht möglich: {{ error }}</p>
</template>
