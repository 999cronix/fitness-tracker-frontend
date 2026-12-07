<script setup lang="ts">
// Okta leitet nach der Anmeldung hierher zurück (/login/callback).
// handleLoginCallback holt die Tokens und leitet zur ursprünglich gewünschten Seite weiter.
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { handleLoginCallback } from '@/auth/okta'

const error = ref<string | null>(null)

onMounted(async () => {
  try {
    await handleLoginCallback()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  }
})
</script>

<template>
  <p v-if="!error">Anmeldung wird abgeschlossen...</p>
  <template v-else>
    <p role="alert">Die Anmeldung ist fehlgeschlagen: {{ error }}</p>
    <RouterLink to="/login">Erneut anmelden</RouterLink>
  </template>
</template>
