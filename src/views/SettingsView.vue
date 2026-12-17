<script setup lang="ts">
// Einstellungen: Darstellung und Wochenziel. "Daten löschen" folgt.
import { onMounted, ref } from 'vue'
import { useTheme } from 'vuetify'
import { fetchSettings, saveSettings } from '@/api/settings'
import { readThemeChoice, saveThemeChoice, type ThemeChoice } from '@/composables/themeChoice'

const theme = useTheme()
const choice = ref<ThemeChoice>(readThemeChoice())

function apply(value: ThemeChoice | null) {
  if (!value) return
  theme.change(value)
  saveThemeChoice(value)
}

// null, solange das Ziel nicht geladen ist
const goal = ref<number | null>(null)
const goalError = ref('')
let savedGoal = 3

onMounted(async () => {
  try {
    savedGoal = (await fetchSettings()).weeklyGoal
    goal.value = savedGoal
  } catch {
    // Ohne Antwort bleibt die Zeile ausgeblendet, die Darstellung geht trotzdem.
  }
})

async function changeGoal() {
  goalError.value = ''
  try {
    savedGoal = (await saveSettings(Number(goal.value))).weeklyGoal
  } catch (err) {
    goalError.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  }
  goal.value = savedGoal
}
</script>

<template>
  <v-radio-group v-model="choice" label="Darstellung" @update:model-value="apply">
    <v-radio label="Dunkel" value="dark" />
    <v-radio label="Hell" value="light" />
    <v-radio label="Wie das Gerät" value="system" />
  </v-radio-group>

  <template v-if="goal !== null">
    <label for="weekly-goal">Wochenziel (Trainings pro Woche)</label>
    <select id="weekly-goal" v-model.number="goal" @change="changeGoal">
      <option v-for="n in 7" :key="n" :value="n">{{ n }}</option>
    </select>
    <p v-if="goalError" role="alert">{{ goalError }}</p>
  </template>
</template>
