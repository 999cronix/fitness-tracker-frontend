<script setup lang="ts">
// Einstellungen: Name, Darstellung, Wochenziel und die eigenen Daten löschen.
import { onMounted, ref } from 'vue'
import { useTheme } from 'vuetify'
import { deleteMyData, fetchSettings, saveSettings } from '@/api/settings'
import { getUserId, getUserName } from '@/auth/okta'
import DeleteDataDialog from '@/components/DeleteDataDialog.vue'
import ErrorState from '@/components/ErrorState.vue'
import { clearDraft } from '@/composables/draft'
import { clearLiveSession } from '@/composables/liveSession'
import { useUiStore } from '@/stores/ui'
import { readThemeChoice, saveThemeChoice, type ThemeChoice } from '@/composables/themeChoice'

const theme = useTheme()
const ui = useUiStore()
const userName = ref<string | null>(null)

const confirming = ref(false)
const deleteError = ref('')

async function removeData() {
  confirming.value = false
  deleteError.value = ''
  try {
    await deleteMyData()
  } catch (err) {
    deleteError.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
    return
  }
  // Auch Entwurf und Live-Training im Browser, sie könnten gelöschte Übungen enthalten
  try {
    const userId = await getUserId()
    clearDraft(userId)
    clearLiveSession(userId)
  } catch {
    // Ohne Kennung gibt es keinen Entwurf.
  }
  ui.notify('Alle deine Daten wurden gelöscht.')
}

onMounted(async () => {
  try {
    userName.value = await getUserName()
  } catch {
    // Ohne Namen bleibt die Zeile weg.
  }
})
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

// Ohne Antwort bleibt die Auswahl weg, die Darstellung geht trotzdem.
async function loadGoal() {
  goalError.value = ''
  try {
    savedGoal = (await fetchSettings()).weeklyGoal
    goal.value = savedGoal
  } catch (err) {
    goalError.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  }
}

onMounted(loadGoal)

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
  <p v-if="userName">
    Angemeldet als <strong>{{ userName }}</strong>
  </p>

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
  <ErrorState
    v-else-if="goalError"
    :message="`Wochenziel nicht geladen: ${goalError}`"
    @retry="loadGoal"
  />

  <section class="data">
    <h2>Daten</h2>
    <p>
      Gespeichert werden deine Trainings, Pläne, eigenen Übungen, Wiederholungsbereiche und das
      Wochenziel. Die Anmeldung läuft über Okta.
    </p>
    <v-btn color="error" variant="outlined" data-test="daten-loeschen" @click="confirming = true">
      Alle meine Daten löschen
    </v-btn>
    <p v-if="deleteError" role="alert">{{ deleteError }}</p>
  </section>

  <DeleteDataDialog v-model="confirming" @confirm="removeData" />
</template>

<style scoped>
.data {
  margin-top: var(--space-6);
}
</style>
