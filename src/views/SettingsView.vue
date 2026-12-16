<script setup lang="ts">
// Einstellungen. Bisher nur die Themenwahl; Wochenziel und "Daten löschen" folgen.
import { ref } from 'vue'
import { useTheme } from 'vuetify'
import { readThemeChoice, saveThemeChoice, type ThemeChoice } from '@/composables/themeChoice'

const theme = useTheme()
const choice = ref<ThemeChoice>(readThemeChoice())

function apply(value: ThemeChoice | null) {
  if (!value) return
  theme.change(value)
  saveThemeChoice(value)
}
</script>

<template>
  <v-radio-group v-model="choice" label="Darstellung" @update:model-value="apply">
    <v-radio label="Dunkel" value="dark" />
    <v-radio label="Hell" value="light" />
    <v-radio label="Wie das Gerät" value="system" />
  </v-radio-group>
</template>
