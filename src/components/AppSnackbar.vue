<script setup lang="ts">
// Kurze Meldung unten am Bildschirm, für 4 Sekunden.
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
</script>

<template>
  <v-snackbar v-model="ui.visible" :timeout="4000">
    <span role="status">{{ ui.message }}</span>
  </v-snackbar>
</template>
