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
  <div class="login">
    <h1 class="wordmark">Fitness-Tracker</h1>
    <p>Melde dich an, um deine Trainings zu sehen und neue einzutragen.</p>
    <v-btn color="primary" size="large" block :disabled="redirecting" @click="login">
      {{ redirecting ? 'Weiterleitung...' : 'Mit Okta anmelden' }}
    </v-btn>
    <p class="hint">Neu hier? Registriere dich auf der nächsten Seite.</p>
    <p v-if="error" role="alert">Anmeldung nicht möglich: {{ error }}</p>
  </div>
</template>

<style scoped>
.login {
  max-width: 360px;
  margin: 0 auto;
  padding-top: 20vh;
  text-align: center;
}

.wordmark {
  font-size: 2rem;
  letter-spacing: 0.04em;
}

.hint {
  margin-top: var(--space-4);
  color: var(--text-muted);
  font-size: 0.875rem;
}
</style>
